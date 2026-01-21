/* ===============================
   DOM REFERENCES
================================ */

const canvas = document.querySelector("#canvas");
const layersList = document.querySelector("#layersList");

const propWidth = document.querySelector("#prop-width");
const propHeight = document.querySelector("#prop-height");
const propBg = document.querySelector("#prop-bg");
const propRotate = document.querySelector("#prop-rotate");
const propText = document.querySelector("#prop-text");

const layerUpBtn = document.querySelector("#layer-up");
const layerDownBtn = document.querySelector("#layer-down");

const themeBtn = document.querySelector("#themeBtn");

/* ===============================
   CENTRAL STATE (BRAIN)
================================ */

const state = {
    elements: [],
    selectedId: null,
    theme: localStorage.getItem("theme") || "dark"
};

/* ===============================
   INITIAL THEME APPLY
================================ */

document.body.dataset.theme = state.theme;
themeBtn.textContent = state.theme === "light" ? "Light Mode" : "Dark Mode";

/* ===============================
   UTILITY FUNCTIONS
================================ */

function createId() {
    return Date.now() + Math.random();
}

function getSelected() {
    return state.elements.find(el => el.id === state.selectedId);
}

function saveState() {
    localStorage.setItem("layout", JSON.stringify(state.elements));
    localStorage.setItem("theme", state.theme);
}

/* ===============================
   ELEMENT CREATION
================================ */

function addElement(type) {
    const element = {
        id: createId(),
        type,
        x: 50,
        y: 50,
        width: 120,
        height: 80,
        rotation: 0,
        background: type === "text" ? "transparent" : "#ff9800",
        text: type === "text" ? "Text" : "",
        zIndex: state.elements.length + 1
    };

    state.elements.push(element);
    renderElement(element);
    updateLayers();
    saveState();
}

document.getElementById("add-rect").onclick = () => addElement("rect");
document.getElementById("add-text").onclick = () => addElement("text");

/* ===============================
   RENDERING
================================ */

function renderElement(data) {
    const div = document.createElement("div");
    div.className = "element";
    div.dataset.id = data.id;

    applyStyles(div, data);

    canvas.appendChild(div);
}

function applyStyles(div, data) {
    div.style.left = data.x + "px";
    div.style.top = data.y + "px";
    div.style.width = data.width + "px";
    div.style.height = data.height + "px";
    div.style.background = data.background;
    div.style.transform = `rotate(${data.rotation}deg)`;
    div.style.zIndex = data.zIndex;
    div.textContent = data.text;
}

/* ===============================
   SELECTION SYSTEM
================================ */

function selectElement(id, e) {
    e.stopPropagation();
    clearSelection();

    state.selectedId = id;
    const el = document.querySelector(`[data-id="${id}"]`);
    el.classList.add("selected");

    addResizeHandles(el);
    bindProperties();
}

function clearSelection() {
    document.querySelectorAll(".selected").forEach(el => {
        el.classList.remove("selected");
        el.querySelectorAll(".handle").forEach(h => h.remove());
    });
    state.selectedId = null;
}

canvas.addEventListener("mousedown", (e) => {
    if (e.target === canvas) {
        clearSelection();
    }
});

/* ===============================
   RESIZE HANDLES
================================ */

function addResizeHandles(el) {
    ["tl", "tr", "bl", "br"].forEach(pos => {
        const handle = document.createElement("div");
        handle.className = `handle ${pos}`;
        handle.dataset.pos = pos;
        handle.addEventListener("mousedown", startResize);
        el.appendChild(handle);
    });
}

/* ===============================
   DRAGGING 
================================ */

let activeEl = null;
let offsetX = 0;
let offsetY = 0;

canvas.addEventListener("mousedown", (e) => {
    e.stopPropagation(); // ✅ CRITICAL FIX

    const target = e.target.closest(".element");
    if (!target) return;

    const id = Number(target.dataset.id);

    // Ensure element is selected
    if (state.selectedId !== id) {
        selectElement(id, e);
    }

    activeEl = getSelected();
    if (!activeEl) return;

    const rect = target.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();

    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;

    document.addEventListener("mousemove", drag);
    document.addEventListener("mouseup", stopAction);
});

function drag(e) {
    if (!activeEl) return;

    const canvasRect = canvas.getBoundingClientRect();

    activeEl.x = e.clientX - canvasRect.left - offsetX;
    activeEl.y = e.clientY - canvasRect.top - offsetY;

    applyStyles(
        document.querySelector(`[data-id="${activeEl.id}"]`),
        activeEl
    );
}

/* ===============================
   RESIZING
================================ */

let resizeDir = null;

function startResize(e) {
    e.stopPropagation();
    resizeDir = e.target.dataset.pos;
    activeEl = getSelected();

    document.addEventListener("mousemove", resize);
    document.addEventListener("mouseup", stopAction);
}

function resize(e) {
    if (!activeEl) return;

    activeEl.width = Math.max(
        30,
        e.pageX - canvas.offsetLeft - activeEl.x
    );

    activeEl.height = Math.max(
        30,
        e.pageY - canvas.offsetTop - activeEl.y
    );

    applyStyles(
        document.querySelector(`[data-id="${activeEl.id}"]`),
        activeEl
    );
}

/* ===============================
   STOP DRAG / RESIZE
================================ */

function stopAction() {
    document.removeEventListener("mousemove", drag);
    document.removeEventListener("mousemove", resize);
    document.removeEventListener("mouseup", stopAction);
    activeEl = null;
    saveState();
}

/* ===============================
   PROPERTIES PANEL
================================ */

function bindProperties() {
    const el = getSelected();
    if (!el) return;

    propWidth.value = el.width;
    propHeight.value = el.height;
    propBg.value = el.background;
    propRotate.value = el.rotation;
    propText.value = el.text;
}

[propWidth, propHeight, propBg, propRotate, propText].forEach(() => {
    propWidth.oninput =
        propHeight.oninput =
        propBg.oninput =
        propRotate.oninput =
        propText.oninput = () => {
            const el = getSelected();
            if (!el) return;

            el.width = +propWidth.value;
            el.height = +propHeight.value;
            el.background = propBg.value;
            el.rotation = +propRotate.value;
            el.text = propText.value;

            applyStyles(
                document.querySelector(`[data-id="${el.id}"]`),
                el
            );
            saveState();
        };
});

/* ===============================
   LAYERS PANEL
================================ */

function updateLayers() {
    layersList.innerHTML = "";

    state.elements
        .slice()
        .reverse()
        .forEach(el => {
            const li = document.createElement("li");

            // If text element → show its text
            if (el.type === "text") {
                const preview = el.text.trim() || "Empty Text";
                li.textContent = `Text: ${preview.slice(0, 20)}`;
            } 
            // Otherwise rectangle
            else {
                const preview = el.text.trim() || "Empty Text";
                li.textContent = `Rectangle: ${preview.slice(0, 20)}`;
            }

            // Highlight selected layer
            if (el.id === state.selectedId) {
                li.style.fontWeight = "bold";
            }

            li.onclick = (e) => {
                e.stopPropagation();
                selectElement(el.id, e);
            };

            layersList.appendChild(li);
        });
}



function changeLayer(direction) {
    const el = getSelected();
    if (!el) return;

    const index = state.elements.findIndex(e => e.id === el.id);
    if (index === -1) return;

    if (direction === "up" && index < state.elements.length - 1) {
        [state.elements[index], state.elements[index + 1]] =
            [state.elements[index + 1], state.elements[index]];
    }

    if (direction === "down" && index > 0) {
        [state.elements[index], state.elements[index - 1]] =
            [state.elements[index - 1], state.elements[index]];
    }

    // Re-assign zIndex based on new order
    state.elements.forEach((el, i) => {
        el.zIndex = i + 1;
        const domEl = document.querySelector(`[data-id="${el.id}"]`);
        if (domEl) domEl.style.zIndex = el.zIndex;
    });

    updateLayers();
    saveState();
}

layerUpBtn.onclick = () => changeLayer("up");
layerDownBtn.onclick = () => changeLayer("down");


/* ===============================
   KEYBOARD CONTROLS
================================ */

document.addEventListener("keydown", e => {
    const el = getSelected();
    if (!el) return;

    if (e.key === "Delete") {
        state.elements = state.elements.filter(x => x.id !== el.id);
        document.querySelector(`[data-id="${el.id}"]`).remove();
        clearSelection();
        updateLayers();
        saveState();
    }

    const step = 5;

    if (e.key === "ArrowLeft") el.x -= step;
    if (e.key === "ArrowRight") el.x += step;
    if (e.key === "ArrowUp") el.y -= step;
    if (e.key === "ArrowDown") el.y += step;

    applyStyles(
        document.querySelector(`[data-id="${el.id}"]`),
        el
    );
});

/* ===============================
   EXPORT FUNCTIONALITY
================================ */

document.getElementById("export-json").onclick = () => {
    download(
        new Blob([JSON.stringify(state.elements)], { type: "application/json" }),
        "design.json"
    );
};

document.getElementById("export-html").onclick = () => {
    let html = `<div style="position:relative">`;

    state.elements.forEach(e => {
        html += `
      <div style="
        position:absolute;
        left:${e.x}px;
        top:${e.y}px;
        width:${e.width}px;
        height:${e.height}px;
        background:${e.background};
        transform:rotate(${e.rotation}deg);
      ">${e.text}</div>
    `;
    });

    html += `</div>`;

    download(new Blob([html], { type: "text/html" }), "design.html");
};

function download(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
}

/* ===============================
   THEME TOGGLE
================================ */

themeBtn.onclick = () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.body.dataset.theme = state.theme;
    themeBtn.textContent =
        state.theme === "light" ? "Light Mode" : "Dark Mode";
    saveState();
};

/* ===============================
   LOAD SAVED STATE
================================ */

(function load() {
    const saved = JSON.parse(localStorage.getItem("layout") || "[]");
    state.elements = saved;
    state.elements.forEach(renderElement);
    updateLayers();
})();
