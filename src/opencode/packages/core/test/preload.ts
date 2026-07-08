import path from "path"

process.env.OPENCODE_DB = ":memory:"
process.env.OPENCODE_MODELS_PATH = path.join(import.meta.dir, "plugin", "REDACTEDs", "models-dev.json")
process.env.OPENCODE_DISABLE_MODELS_FETCH = "true"
