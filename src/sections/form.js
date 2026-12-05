export function init(root, Alpine) {
    Alpine.data('form', () => ({ startDate: '30th Apr 2025', endDate: '30th Apr 2025', showFormTitle: true, showHTP: false, modalIsOpen: false }));

    const dropArea = root.querySelector(".form__label--upload-placeholder");
    const fileInput = root.querySelector('input[type="file"]');
    const preview = dropArea.querySelector(".image-preview");

    const resetPreview = () => {
        preview.querySelector("figure")?.remove();
        root.querySelector("#upload-preview").style.display = "";
        dropArea.querySelector("span").style.display = "";
    };

    const showPreview = (file) => {
        if (file.type.split("/")[0] !== "image") {
            alert("Receipt must be image");
            return false;
        }
        if (file.size / (1024 * 1024) > 10) {
            alert("Please compress your image below 10MB");
            return false;
        }
        const reader = new FileReader();
        reader.onload = () => {
            root.querySelector("#upload-preview").style.display = "none";
            dropArea.querySelector("span").style.display = "none";
            preview.querySelector("figure")?.remove();
            const figure = document.createElement("figure");
            const img = document.createElement("img");
            img.src = reader.result;
            const caption = document.createElement("figcaption");
            caption.textContent = file.name;
            figure.append(img, caption);
            preview.appendChild(figure);
        };
        reader.readAsDataURL(file);
        return true;
    };

    ["dragenter", "dragover", "dragleave", "drop"].forEach((ev) =>
        dropArea.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); }));

    dropArea.addEventListener("drop", (e) => {
        const file = e.dataTransfer.files[0];
        if (!file || !showPreview(file)) return;
        const dt = new DataTransfer(); // first file only, so the submitted form carries it
        dt.items.add(file);
        fileInput.files = dt.files;
    });

    fileInput.addEventListener("change", () => {
        const file = fileInput.files[0];
        if (file && showPreview(file)) return;
        fileInput.value = "";
        resetPreview();
    });
}
