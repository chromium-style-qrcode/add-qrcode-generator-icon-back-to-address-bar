import { execFileSync } from 'node:child_process'

export default function globalSetup(): void {
  execFileSync('pnpm', ['build'], { stdio: 'inherit' })
}
