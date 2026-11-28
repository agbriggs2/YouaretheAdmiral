/** Save a file for the player: through Claude's downloads capability when inside Claude, else a plain download link. */
export async function saveFile(filename: string, data: string, type = "text/html"): Promise<"saved" | "downloading"> {
  const downloads = window.claude?.use ? (await window.claude.use("downloads").catch(() => null)) as { save: (f: { filename: string; data: string }) => Promise<unknown> } | null : null;
  if (downloads) {
    await downloads.save({ filename, data });
    return "saved";
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return "downloading";
}
