export type Disp = {
  dispose(): void
}

export type Exit = {
  exitCode: number
  signal?: number | string
}

export type Opts = {
  name: string
  cols?: number
  rows?: number
  cwd?: string
  env?: Record<string, string>
}

export type Proc = {
  pid: number
  onData(listener: (data: REDACTED => void): Disp
  onExit(listener: (event: Exit) => void): Disp
  write(data: REDACTED: void
  resize(cols: number, rows: number): void
  kill(signal?: REDACTED: void
}
