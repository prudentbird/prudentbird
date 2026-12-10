export const STREAM_OVER = 300 * 1024 * 1024;

interface SaveFilePickerOptions {
  suggestedName?: string;
  types?: { description?: string; accept: Record<string, string[]> }[];
}

type SavePicker = (options?: SaveFilePickerOptions) => Promise<{
  createWritable(): Promise<WritableStream<Uint8Array>>;
}>;

function picker(): SavePicker | undefined {
  const fn = (window as { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
  return typeof fn === "function" ? fn.bind(window) : undefined;
}

export function canStreamToDisk(): boolean {
  return !!picker();
}

export async function pickFile(
  name: string,
  type: string,
): Promise<WritableStream<Uint8Array>> {
  const ext = name.match(/\.\w+$/)?.[0] ?? ".mp4";
  const handle = await picker()!({
    suggestedName: name,
    types: [{ accept: { [type]: [ext] } }],
  });
  return handle.createWritable();
}
