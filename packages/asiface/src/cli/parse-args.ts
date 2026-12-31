import path from 'node:path';

/** An option of a command */
interface ArgSpec<Name extends string> {
  /** Such as "--input-asi" */
  flag: string;
  name: Name;
  required?: boolean;
  desc: string;
}

/**
 * Parse the options of the command, each of which has a value. Print the help
 * and exit if one is unknown or missing.
 *
 * @returns The values by the `name` of the option
 */
export default function parseArgs<Name extends string>(
  spec: ArgSpec<Name>[],
  description: string
): Record<Name, string> {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    printHelp(spec, description);
    process.exit(0);
  }

  const result: Partial<Record<Name, string>> = {};
  const specByFlag: Record<string, ArgSpec<Name>> = {};
  for (const s of spec) {
    specByFlag[s.flag] = s;
  }

  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    const s = specByFlag[flag];
    if (!s) {
      console.error(`Unknown option: ${flag}\n`);
      printHelp(spec, description);
      process.exit(1);
    }
    if (i + 1 >= args.length) {
      console.error(`Missing value for ${flag}\n`);
      printHelp(spec, description);
      process.exit(1);
    }
    result[s.name] = args[++i];
  }

  const missing = spec
    .filter(s => s.required && !(s.name in result))
    .map(s => s.flag);
  if (missing.length > 0) {
    console.error(`Missing required option(s): ${missing.join(', ')}\n`);
    printHelp(spec, description);
    process.exit(1);
  }

  return result as Record<Name, string>;
}

/** Print how to use the command. */
function printHelp(spec: ArgSpec<string>[], description: string) {
  const cmd = path.basename(process.argv[1], '.js');
  const parts = spec.map(
    s => s.required ? `${s.flag} <${s.name}>` : `[${s.flag} <${s.name}>]`
  );

  const lines = [`Usage: ${cmd} ${parts.join(' ')}`];
  if (description) {
    lines.push('', description);
  }

  const maxFlagLen = Math.max(...spec.map(s => s.flag.length));
  lines.push('', 'Options:');
  for (const s of spec) {
    const req = s.required ? ' (required)' : '';
    lines.push(`  ${s.flag.padEnd(maxFlagLen + 2)}${s.desc}${req}`);
  }
  lines.push(`  ${'--help'.padEnd(maxFlagLen + 2)}Show this help message`);

  console.error(lines.join('\n'));
}
