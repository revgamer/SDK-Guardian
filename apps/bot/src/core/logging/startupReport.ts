/**
 * Readable startup list for the terminal, in the same style as Cortana:
 *
 *   📦 Loading slash commands...
 *   ✅ Loaded: /ping from system/ping.ts
 *
 * Written straight to the terminal from the main thread, so emoji display
 * correctly in Windows PowerShell.
 */
import type { OnCommandLoaded } from '../loaders/commandLoader.js';

function write(line: string): void {
  process.stdout.write(`${line}\n`);
}

export const startupReport = {
  header(): void {
    write('\n📦 Loading slash commands...\n');
  },
  command: ((info) => {
    write(`✅ Loaded: /${info.name} from ${info.moduleName}/${info.file}`);
  }) satisfies OnCommandLoaded,
  summary(commands: number, components: number, events: number): void {
    write(`\n🔁 ${commands} commands, ${components} buttons/forms, ${events} events ready\n`);
  },
};
