// x-data="dropzone": state for one <x-dropzone> (markup and attributes: dropzone.html).
//
// Two ways in, one source of truth:
//   browse   the visitor picks a file -> the input's change event -> change()
//   drop     a file is dropped on the label -> drop() checks it and copies it into the input
// Either way the file ends up in the <input type="file"> (x-ref="input"), which is what the
// form submits. preview only drives what the box shows.
import { knit } from 'knit-and-stitches';

knit('dropzone', () => ({
    preview: null as { url: string; name: string } | null, // { url, name } of the chosen image; url is an object URL, freed in clear()

    // Check a file and show it. Returns false (after telling the visitor why) if it is not
    // an image or is over 10 MB; the caller then leaves the input empty.
    pick(file: File): boolean {
        if (file.type.split('/')[0] !== 'image') return alert('File must be an image'), false;
        if (file.size / (1024 * 1024) > 10) return alert('Please choose an image under 10MB'), false;
        this.clear();
        this.preview = { url: URL.createObjectURL(file), name: file.name };
        return true;
    },

    // Object URLs hold the file in memory until revoked: free the old one whenever the preview changes.
    clear() {
        if (this.preview) URL.revokeObjectURL(this.preview.url);
        this.preview = null;
    },

    // Picked through the browse dialog. A rejected or cancelled pick empties the input, so
    // the form cannot submit a file the visitor was just told is not allowed.
    change() {
        const input = this.$refs.input as HTMLInputElement;
        const file = input.files?.[0];
        if (file && this.pick(file)) return;
        input.value = '';
        this.clear();
    },

    // Dropped on the box. Browsers do not put dropped files into an input on their own,
    // so copy it in through a DataTransfer; without this the preview would show but the
    // form would submit no file.
    drop(e: DragEvent) {
        const file = e.dataTransfer?.files[0];
        if (!file || !this.pick(file)) return;
        const dt = new DataTransfer(); // first file only, so the submitted form carries it
        dt.items.add(file);
        (this.$refs.input as HTMLInputElement).files = dt.files;
    },

    destroy() { this.clear(); }, // removed from the page: free the preview's memory
}));
