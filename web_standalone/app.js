"use strict";

const STORAGE_KEY = "pywfp-todo-tasks-v1";
const taskForm = document.querySelector("#task-form");
const taskList = document.querySelector("#task-list");
const statusMessage = document.querySelector("#status-message");
const emptyMessage = document.querySelector("#empty-message");
const filterSelect = document.querySelector("#task-filter");
const titleInput = document.querySelector("#task-text");
const descriptionInput = document.querySelector("#task-description");
const locationInput = document.querySelector("#task-location");
const urlInput = document.querySelector("#task-url");
const dateInput = document.querySelector("#task-date");
const timeInput = document.querySelector("#task-time");
const submitButton = document.querySelector("#save-button");
const formTitle = document.querySelector("#form-title");
const cancelEditButton = document.querySelector("#cancel-edit");
const importFileInput = document.querySelector("#import-file");

const supportedViews = new Set(["all", "today", "scheduled", "overdue", "completed"]);
const queryView = new URLSearchParams(window.location.search).get("view");
filterSelect.value = supportedViews.has(queryView) ? queryView : "all";

let tasks = [];
let editingId = null;
let storageReady = true;

function showStatus(message, isError = false) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("is-error", isError);
}

function makeId() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function validateDueAt(value) {
    if (!value) return "";
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
    if (!match) throw new Error("Termín nemá platný formát.");
    const [, year, month, day, hour, minute] = match.map(Number);
    const date = new Date(year, month - 1, day, hour, minute);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 ||
        date.getDate() !== day || date.getHours() !== hour || date.getMinutes() !== minute) {
        throw new Error("Zadaný termín neexistuje.");
    }
    if (minute % 5 !== 0) throw new Error("Minúty musia byť v 5-minútových intervaloch.");
    return value;
}

function normalizeTask(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        throw new Error("Záznam úlohy nemá správny formát.");
    }
    const text = value.text === undefined || value.text === null ? "" : value.text;
    if (typeof text !== "string" || typeof value.done !== "boolean") {
        throw new Error("Úloha musí obsahovať text a stav dokončenia.");
    }
    if (!text.trim()) throw new Error("Názov úlohy nesmie byť prázdny.");
    const stringField = (field) => {
        if (value[field] === undefined || value[field] === null) return "";
        if (typeof value[field] !== "string") throw new Error(`Pole "${field}" musí byť text.`);
        return value[field];
    };
    const dueAt = validateDueAt(stringField("due_at"));
    const url = stringField("url").trim();
    if (url) {
        let parsed;
        try {
            parsed = new URL(url);
        } catch {
            throw new Error("Odkaz nemá platný formát.");
        }
        if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname) {
            throw new Error("Odkaz musí začínať na http:// alebo https://.");
        }
    }
    return {
        id: typeof value.id === "string" && value.id ? value.id : makeId(),
        text: text.trim(),
        done: value.done,
        due_at: dueAt,
        description: stringField("description"),
        location: stringField("location"),
        url,
    };
}

function readStoredTasks() {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (serialized === null) return [];
    const parsed = JSON.parse(serialized);
    if (!Array.isArray(parsed)) throw new Error("Uložené dáta nie sú zoznam úloh.");
    return parsed.map(normalizeTask);
}

try {
    tasks = readStoredTasks();
} catch (error) {
    storageReady = false;
    showStatus(`Úlohy sa nepodarilo načítať: ${error.message} Export/import alebo oprava dát je potrebná.`, true);
}

function persistTasks(nextTasks, allowRecovery = false) {
    if (!storageReady && !allowRecovery) {
        showStatus("Ukladanie je zablokované, pretože existujúce dáta sa nepodarilo načítať.", true);
        return false;
    }
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTasks));
    } catch (error) {
        showStatus(`Úlohy sa nepodarilo uložiť: ${error.message}`, true);
        return false;
    }
    storageReady = true;
    tasks = nextTasks;
    render();
    return true;
}

function localDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function formatDueAt(value) {
    if (!value) return "";
    const [datePart, timePart] = value.split("T");
    const [year, month, day] = datePart.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return `${new Intl.DateTimeFormat("sk-SK", {
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(date)} o ${timePart}`;
}

function isOverdue(task, now = new Date()) {
    return !task.done && Boolean(task.due_at) && task.due_at < localDateKey(now) + "T" +
        `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function getVisibleTasks(view) {
    const today = localDateKey();
    return tasks
        .map((task, index) => ({ ...task, originalIndex: index }))
        .filter((task) => {
            if (view === "today") return !task.done && task.due_at.startsWith(today);
            if (view === "scheduled") return !task.done && Boolean(task.due_at);
            if (view === "overdue") return isOverdue(task);
            if (view === "completed") return task.done;
            return true;
        })
        .sort((a, b) => {
            if (a.done !== b.done) return Number(a.done) - Number(b.done);
            if (Boolean(a.due_at) !== Boolean(b.due_at)) return Number(!a.due_at) - Number(!b.due_at);
            return a.due_at.localeCompare(b.due_at) || a.text.localeCompare(b.text, "sk");
        });
}

function createActionButton(label, action, className = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.dataset.action = action;
    if (className) button.className = className;
    return button;
}

function renderTask(task) {
    const item = document.createElement("li");
    item.className = `task-item${task.done ? " is-done" : ""}`;
    item.dataset.id = task.id;

    const main = document.createElement("div");
    main.className = "task-main";
    const copy = document.createElement("div");
    copy.className = "task-copy";

    const title = document.createElement("p");
    title.className = "task-title";
    title.textContent = task.text;
    copy.append(title);

    const metadata = [task.due_at ? formatDueAt(task.due_at) : "", task.location].filter(Boolean).join(" · ");
    if (metadata) {
        const meta = document.createElement("p");
        meta.className = "task-meta";
        meta.textContent = metadata;
        copy.append(meta);
    }
    if (task.description) {
        const description = document.createElement("p");
        description.className = "task-description";
        description.textContent = task.description;
        copy.append(description);
    }
    if (task.url) {
        const link = document.createElement("a");
        link.className = "task-link";
        link.href = task.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Otvoriť odkaz";
        copy.append(link);
    }

    const actions = document.createElement("div");
    actions.className = "task-actions";
    actions.append(
        createActionButton(task.done ? "Obnoviť" : "Dokončiť", "toggle"),
        createActionButton("Upraviť", "edit"),
        createActionButton("Zmazať", "delete", "delete-button"),
    );
    main.append(copy, actions);
    item.append(main);
    return item;
}

function render() {
    const view = filterSelect.value;
    const visibleTasks = getVisibleTasks(view);
    taskList.replaceChildren(...visibleTasks.map(renderTask));
    emptyMessage.hidden = visibleTasks.length > 0;
    emptyMessage.textContent = tasks.length === 0
        ? "Zatiaľ tu nie sú žiadne úlohy."
        : "Pre tento filter sa nenašli úlohy.";

    document.querySelector("#total-count").textContent = String(tasks.length);
    document.querySelector("#active-count").textContent = String(tasks.filter((task) => !task.done).length);
    document.querySelector("#completed-count").textContent = String(tasks.filter((task) => task.done).length);
    document.querySelector("#overdue-count").textContent = String(tasks.filter(isOverdue).length);
    document.querySelector("#list-title").textContent = ({
        all: "Všetky úlohy",
        today: "Dnes",
        scheduled: "Naplánované úlohy",
        overdue: "Úlohy po termíne",
        completed: "Dokončené úlohy",
    })[view];
}

function resetForm() {
    taskForm.reset();
    editingId = null;
    formTitle.textContent = "Pridať úlohu";
    submitButton.textContent = "Pridať úlohu";
    cancelEditButton.hidden = true;
}

function startEditing(task) {
    editingId = task.id;
    titleInput.value = task.text;
    descriptionInput.value = task.description;
    locationInput.value = task.location;
    urlInput.value = task.url;
    if (task.due_at) {
        [dateInput.value, timeInput.value] = task.due_at.split("T");
    } else {
        dateInput.value = "";
        timeInput.value = "";
    }
    formTitle.textContent = "Upraviť úlohu";
    submitButton.textContent = "Uložiť zmeny";
    cancelEditButton.hidden = false;
    titleInput.focus();
    taskForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

taskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = titleInput.value.trim();
    if (!text) {
        showStatus("Názov úlohy nesmie byť prázdny.", true);
        titleInput.focus();
        return;
    }
    if (Boolean(dateInput.value) !== Boolean(timeInput.value)) {
        showStatus("Vyplň dátum aj čas, alebo nechaj obe polia prázdne.", true);
        return;
    }

    try {
        const dueAt = dateInput.value ? validateDueAt(`${dateInput.value}T${timeInput.value}`) : "";
        const normalizedUrl = normalizeTask({
            text,
            done: false,
            due_at: dueAt,
            description: descriptionInput.value.trim(),
            location: locationInput.value.trim(),
            url: urlInput.value.trim(),
        }).url;
        const existing = tasks.find((task) => task.id === editingId);
        const updatedTask = {
            id: editingId || makeId(),
            text,
            done: existing ? existing.done : false,
            due_at: dueAt,
            description: descriptionInput.value.trim(),
            location: locationInput.value.trim(),
            url: normalizedUrl,
        };
        const nextTasks = existing
            ? tasks.map((task) => task.id === editingId ? updatedTask : task)
            : [...tasks, updatedTask];
        if (persistTasks(nextTasks)) {
            resetForm();
            showStatus(existing ? "Zmeny boli uložené." : "Úloha bola pridaná.");
        }
    } catch (error) {
        showStatus(error.message, true);
    }
});

cancelEditButton.addEventListener("click", resetForm);
filterSelect.addEventListener("change", () => {
    const url = new URL(window.location.href);
    if (filterSelect.value === "all") url.searchParams.delete("view");
    else url.searchParams.set("view", filterSelect.value);
    window.history.replaceState({}, "", url);
    render();
});

taskList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const item = button.closest("[data-id]");
    const task = tasks.find((entry) => entry.id === item?.dataset.id);
    if (!task) return;

    if (button.dataset.action === "edit") {
        startEditing(task);
        return;
    }
    if (button.dataset.action === "delete") {
        if (!window.confirm(`Naozaj chceš zmazať úlohu „${task.text}“?`)) return;
        if (persistTasks(tasks.filter((entry) => entry.id !== task.id))) {
            if (editingId === task.id) resetForm();
            showStatus("Úloha bola zmazaná.");
        }
        return;
    }
    if (button.dataset.action === "toggle") {
        const nextTasks = tasks.map((entry) =>
            entry.id === task.id ? { ...entry, done: !entry.done } : entry
        );
        if (persistTasks(nextTasks)) showStatus("Stav úlohy bol zmenený.");
    }
});

function parseLegacyTask(line, lineNumber) {
    const separator = line.indexOf(";");
    if (separator < 0) throw new Error(`Riadok ${lineNumber}: chýba oddeľovač úlohy.`);
    const doneValue = line.slice(0, separator);
    if (!["0", "1"].includes(doneValue)) throw new Error(`Riadok ${lineNumber}: neplatný stav úlohy.`);
    const remainder = line.slice(separator + 1);
    let dueAt = "";
    let text = remainder;
    const dueSeparator = remainder.indexOf(";");
    if (dueSeparator >= 0) {
        const candidate = remainder.slice(0, dueSeparator);
        try {
            dueAt = validateDueAt(candidate);
            text = remainder.slice(dueSeparator + 1);
        } catch {
            // Starší textový formát môže obsahovať bodkočiarky v názve úlohy.
        }
    }
    return normalizeTask({ text, done: doneValue === "1", due_at: dueAt });
}

function parseImport(text) {
    const content = text.replace(/^\uFEFF/, "").trim();
    if (!content) throw new Error("Vybraný súbor je prázdny.");
    let parsed;
    try {
        parsed = JSON.parse(content);
    } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
    }
    if (Array.isArray(parsed)) return parsed.map(normalizeTask);
    if (parsed && typeof parsed === "object") return [normalizeTask(parsed)];

    return content.split(/\r?\n/).filter((line) => line.trim()).map((line, index) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("{")) {
            try {
                return normalizeTask(JSON.parse(trimmed));
            } catch (error) {
                throw new Error(`Riadok ${index + 1}: ${error.message}`);
            }
        }
        return parseLegacyTask(trimmed, index + 1);
    });
}

document.querySelector("#import-button").addEventListener("click", () => importFileInput.click());
importFileInput.addEventListener("change", async () => {
    const file = importFileInput.files?.[0];
    if (!file) return;
    try {
        const importedTasks = parseImport(await file.text());
        if (tasks.length && !window.confirm(`Import nahradí aktuálnych ${tasks.length} úloh. Pokračovať?`)) {
            importFileInput.value = "";
            return;
        }
        if (persistTasks(importedTasks, true)) showStatus(`Naimportovaných úloh: ${importedTasks.length}.`);
    } catch (error) {
        showStatus(`Import sa nepodaril: ${error.message}`, true);
    } finally {
        importFileInput.value = "";
    }
});

document.querySelector("#export-button").addEventListener("click", () => {
    if (!storageReady) {
        showStatus("Zálohu nemožno vytvoriť, pretože uložené dáta sa nepodarilo načítať.", true);
        return;
    }
    const blob = new Blob([`${JSON.stringify(tasks, null, 2)}\n`], { type: "application/json" });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = `todo-zaloha-${localDateKey()}.json`;
    link.click();
    URL.revokeObjectURL(downloadUrl);
    showStatus(`Exportovaných úloh: ${tasks.length}.`);
});

render();
