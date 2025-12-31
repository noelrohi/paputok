#!/usr/bin/env bun

import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.join(__dirname, "..")

const ANIMATIONS = ["manny", "kwitis", "apoy"]
const FRAME_DELAY = 50

function showHelp() {
  console.log(`
paputok - Filipino terminal fireworks

Usage: paputok [animation] [loops]
       paputok --random [loops]

Arguments:
  animation    Animation to play (default: manny)
               Available: ${ANIMATIONS.join(", ")}
  loops        Number of loops, or -1 for infinite (default: 20)

Options:
  --random     Play a random animation
  --help, -h   Show this help message

Examples:
  paputok                  Play manny with fireworks 20 times
  paputok kwitis 5         Play kwitis animation 5 times
  paputok apoy -1          Play apoy animation infinitely
  paputok --random         Play random animation 20 times
`)
  process.exit(0)
}

function parseArgs() {
  const args = process.argv.slice(2)

  if (args.includes("--help") || args.includes("-h")) {
    showHelp()
  }

  const isRandom = args.includes("--random")
  let animation: string
  let loops: number

  if (isRandom) {
    animation = ANIMATIONS[Math.floor(Math.random() * ANIMATIONS.length)]
    const idx = args.indexOf("--random")
    loops = args[idx + 1] ? parseInt(args[idx + 1]) : 20
  } else {
    animation = args[0] || "manny"
    loops = args[1] ? parseInt(args[1]) : 20
  }

  return { animation, loops }
}

function loadFrames(animation: string): string[] {
  const folderPath = path.join(rootDir, animation)

  if (!fs.existsSync(folderPath)) {
    console.error(`Animation '${animation}' not found.`)
    console.error(`Available: ${ANIMATIONS.join(", ")}`)
    process.exit(1)
  }

  const frames: string[] = []
  let i = 0

  while (fs.existsSync(path.join(folderPath, `${i}.txt`))) {
    frames.push(fs.readFileSync(path.join(folderPath, `${i}.txt`), "utf8"))
    i++
  }

  if (frames.length === 0) {
    console.error(`Animation '${animation}' has no frames.`)
    process.exit(1)
  }

  return frames
}

async function play(frames: string[], loops: number) {
  const lineCount = frames[0].split("\n").length
  const moveUp = `\x1b[${lineCount}A`
  const hideCursor = "\x1b[?25l"
  const showCursor = "\x1b[?25h"
  const clear = "\x1b[2J\x1b[H"

  // Setup
  process.stdout.write(hideCursor + clear)

  // Handle exit
  const cleanup = () => {
    process.stdout.write(showCursor + "\x1b[0m\n")
    process.exit(0)
  }
  process.on("SIGINT", cleanup)
  process.on("SIGTERM", cleanup)

  let loopCount = 0
  while (loops === -1 || loopCount < loops) {
    for (const frame of frames) {
      process.stdout.write(frame)
      await Bun.sleep(FRAME_DELAY)
      process.stdout.write(moveUp)
    }
    loopCount++
  }

  cleanup()
}

const { animation, loops } = parseArgs()
const frames = loadFrames(animation)
play(frames, loops)
