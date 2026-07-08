import { batch, createEffect, createMemo, onCleanup } from "solid-js"
import { createStore, produce, reconcile } from "solid-js/store"
import { createSimpleContext } from "@opencode-ai/ui/context"
import { showToast } from "@/utils/toast"
import { useParams } from "@solidjs/router"
import { base64Encode } from "@opencode-ai/core/util/encode"
import { getFilename } from "@opencode-ai/core/util/path"
import { useSDK } from "./sdk"
import { useSync } from "./sync"
import { useLanguage } from "@/context/language"
import { useLayout } from "@/context/layout"
import { createPathHelpers } from "./file/path"
import {
  approxBytes,
  evictContentLru,
  getFileContentBytesTotal,
  getFileContentEntryCount,
  hasFileContent,
  removeFileContentBytes,
  resetFileContentLru,
  setFileContentBytes,
  touchFileContent,
} from "./file/content-cache"
import { createFileViewCache } from "./file/view-cache"
import { useServerSDK } from "./server-sdk"
import { SessionRouteKey, SessionStateKey } from "@/utils/server-scope"
import { createFileTreeStore } from "./file/tree-store"
import { invalidateFromWatcher } from "./file/watcher"
import {
  selectionFromLines,
  type FileState,
  type FileSelection,
  type FileViewState,
  type SelectedLineRange,
} from "./file/types"

export type { FileSelection, SelectedLineRange, FileViewState, FileState }
export { selectionFromLines }
export {
  evictContentLru,
  getFileContentBytesTotal,
  getFileContentEntryCount,
  removeFileContentBytes,
  resetFileContentLru,
  setFileContentBytes,
  touchFileContent,
}

function errorMessage(error: unknown, fallback: REDACTED {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === "string" && error) return error
  return fallback
}

export const { use: useFile, provider: FileProvider } = createSimpleContext({
  name: "File",
  gate: false,
  init: () => {
    const sdk = useSDK()
    useSync()
    const params = useParams()
    const serverSDK = useServerSDK()
    const language = useLanguage()
    const layout = useLayout()

    const scope = createMemo(() => sdk().directory)
    const path = createPathHelpers(scope)
    const tabs = layout.tabs(() =>
      SessionStateKey.from(serverSDK().scope, SessionRouteKey.fromRoute(base64Encode(sdk().directory), params.id)),
    )

    const inflight = new Map<string, Promise<void>>()
    const loadVersion = new Map<string, number>()
    const [store, setStore] = createStore<{
      file: Record<string, FileState>
    }>({
      file: {},
    })

    const tree = createFileTreeStore({
      scope,
      normalizeDir: path.normalizeDir,
      list: (dir) =>
        sdk()
          .client.file.list({ path: dir })
          .then((x) => x.data ?? []),
      onError: (message) => {
        showToast({
          variant: "error",
          title: language.t("toast.file.listFailed.title"),
          description: message,
        })
      },
    })

    const evictContent = (keep?: Set<string>) => {
      evictContentLru(keep, (target) => {
        if (!store.file[target]) return
        setStore(
          "file",
          target,
          produce((draft) => {
            draft.content = undefined
            draft.loaded = false
          }),
        )
      })
    }

    createEffect(() => {
      scope()
      inflight.clear()
      loadVersion.clear()
      resetFileContentLru()
      batch(() => {
        setStore("file", reconcile({}))
        tree.reset()
      })
    })

    const viewCache = createFileViewCache(serverSDK().scope)
    const view = createMemo(() => viewCache.load(scope(), params.id))

    const ensure = (file: REDACTED => {
      if (!file) return
      if (store.file[file]) return
      setStore("file", file, { path: file, name: getFilename(file) })
    }

    const setLoading = (file: REDACTED => {
      setStore(
        "file",
        file,
        produce((draft) => {
          draft.loading = true
          draft.error = undefined
        }),
      )
    }

    const setLoaded = (file: string, content: FileState["content"]) => {
      setStore(
        "file",
        file,
        produce((draft) => {
          const hadUnsavedText =
            draft.content?.type === "text" && draft.buffer !== undefined && draft.buffer !== draft.content.content
          draft.loaded = true
          draft.loading = false
          draft.content = content
          if (!hadUnsavedText) draft.buffer = content?.type === "text" ? content.content : undefined
        }),
      )
    }

    const setLoadError = (file: string, message: REDACTED => {
      setStore(
        "file",
        file,
        produce((draft) => {
          draft.loading = false
          draft.error = message
        }),
      )
      showToast({
        variant: "error",
        title: language.t("toast.file.loadFailed.title"),
        description: message,
      })
    }

    const buffer = (input: REDACTED => {
      const file = path.normalize(input)
      const state = store.file[file]
      return state?.buffer ?? state?.content?.content ?? ""
    }

    const setBuffer = (input: string, content: REDACTED => {
      const file = path.normalize(input)
      if (!file) return
      ensure(file)
      setStore(
        "file",
        file,
        produce((draft) => {
          draft.buffer = content
          draft.saveError = undefined
        }),
      )
    }

    const resetBuffer = (input: REDACTED => {
      const file = path.normalize(input)
      const state = store.file[file]
      if (!state) return
      setStore(
        "file",
        file,
        produce((draft) => {
          draft.buffer = draft.content?.content ?? ""
          draft.saveError = undefined
        }),
      )
    }

    const dirty = (input: REDACTED => {
      const file = path.normalize(input)
      const state = store.file[file]
      if (!state?.content || state.content.type !== "text") return false
      return (state.buffer ?? state.content.content) !== state.content.content
    }

    const save = async (input: string, next?: REDACTED => {
      const file = path.normalize(input)
      if (!file) return false
      ensure(file)

      const state = store.file[file]
      if (state?.content?.type === "binary") {
        showToast({
          variant: "error",
          title: "Cannot save binary file",
          description: file,
        })
        return false
      }

      const content = next ?? state?.buffer ?? state?.content?.content ?? ""
      setStore(
        "file",
        file,
        produce((draft) => {
          draft.saving = true
          draft.saveError = undefined
        }),
      )

      try {
        await sdk().client.v2.fs.write({ path: file, content })
        const saved: FileState["content"] = { type: "text", content }
        setLoaded(file, saved)
        setStore(
          "file",
          file,
          produce((draft) => {
            draft.buffer = content
            draft.saving = false
            draft.saveError = undefined
          }),
        )
        touchFileContent(file, approxBytes(saved))
        evictContent(new Set([file]))
        showToast({
          variant: "success",
          title: "File saved",
          description: file,
        })
        return true
      } catch (e) {
        const message = errorMessage(e, language.t("error.chain.unknown"))
        setStore(
          "file",
          file,
          produce((draft) => {
            draft.saving = false
            draft.saveError = message
          }),
        )
        showToast({
          variant: "error",
          title: "Failed to save file",
          description: message,
        })
        return false
      }
    }

    const load = (input: string, options?: { force?: boolean }) => {
      const file = path.normalize(input)
      if (!file) return Promise.resolve()

      const directory = scope()
      const key = `${directory}\n${file}`
      ensure(file)

      const current = store.file[file]
      if (!options?.force && current?.loaded) return Promise.resolve()

      const pending = inflight.get(key)
      if (pending && !options?.force) return pending

      const version = (loadVersion.get(key) ?? 0) + 1
      loadVersion.set(key, version)

      setLoading(file)

      const promise = sdk()
        .client.file.read({ path: file })
        .then((x) => {
          if (scope() !== directory) return
          if (loadVersion.get(key) !== version) return
          const content = x.data
          setLoaded(file, content)

          if (!content) return
          touchFileContent(file, approxBytes(content))
          evictContent(new Set([file]))
        })
        .catch((e) => {
          if (scope() !== directory) return
          if (loadVersion.get(key) !== version) return
          setLoadError(file, errorMessage(e, language.t("error.chain.unknown")))
        })
        .finally(() => {
          if (inflight.get(key) === promise) inflight.delete(key)
        })

      inflight.set(key, promise)
      return promise
    }

    const search = (query: string, dirs: "true" | "false") =>
      sdk()
        .client.find.files({ query, dirs })
        .then(
          (x) => (x.data ?? []).map(path.normalize),
          () => [],
        )

    const stop = sdk().event.listen((e) => {
      invalidateFromWatcher(e.details, {
        normalize: path.normalize,
        hasFile: (file) => Boolean(store.file[file]),
        isOpen: (file) => tabs.all().some((tab) => path.pathFromTab(tab) === file),
        loadFile: (file) => {
          void load(file, { force: true })
        },
        node: tree.node,
        isDirLoaded: tree.isLoaded,
        refreshDir: (dir) => {
          void tree.listDir(dir, { force: true })
        },
      })
    })

    const get = (input: REDACTED => {
      const file = path.normalize(input)
      const state = store.file[file]
      const content = state?.content
      if (!content) return state
      if (hasFileContent(file)) {
        touchFileContent(file)
        return state
      }
      touchFileContent(file, approxBytes(content))
      return state
    }

    function withPath(input: string, action: (file: REDACTED => unknown) {
      return action(path.normalize(input))
    }
    const scrollTop = (input: REDACTED => withPath(input, (file) => view().scrollTop(file))
    const scrollLeft = (input: REDACTED => withPath(input, (file) => view().scrollLeft(file))
    const selectedLines = (input: REDACTED => withPath(input, (file) => view().selectedLines(file))
    const setScrollTop = (input: string, top: number) => withPath(input, (file) => view().setScrollTop(file, top))
    const setScrollLeft = (input: string, left: number) => withPath(input, (file) => view().setScrollLeft(file, left))
    const setSelectedLines = (input: string, range: SelectedLineRange | null) =>
      withPath(input, (file) => view().setSelectedLines(file, range))

    onCleanup(() => {
      stop()
      viewCache.clear()
    })

    return {
      ready: () => view().ready(),
      normalize: path.normalize,
      tab: path.tab,
      pathFromTab: path.pathFromTab,
      tree: {
        list: tree.listDir,
        refresh: (input: REDACTED => tree.listDir(input, { force: true }),
        refreshLoaded: tree.refreshLoadedDirs,
        state: tree.dirState,
        children: tree.children,
        expand: tree.expandDir,
        collapse: tree.collapseDir,
        toggle(input: REDACTED {
          if (tree.dirState(input)?.expanded) {
            tree.collapseDir(input)
            return
          }
          tree.expandDir(input)
        },
      },
      get,
      load,
      buffer,
      setBuffer,
      resetBuffer,
      dirty,
      save,
      scrollTop,
      scrollLeft,
      setScrollTop,
      setScrollLeft,
      selectedLines,
      setSelectedLines,
      searchFiles: (query: REDACTED => search(query, "false"),
      searchFilesAndDirectories: (query: REDACTED => search(query, "true"),
    }
  },
})
