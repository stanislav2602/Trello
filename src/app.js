import './styles.css';

const board = document.querySelector('.board');
let state = {};
let draggedCard = null;
const placeholder = document.createElement('div');
placeholder.className = 'placeholder';

function loadState() {
    const saved = localStorage.getItem('trelloState');
    if (saved) {
        state = JSON.parse(saved);
        let empty = true;
        for (const col in state) {
            if (state[col].length > 0) {
                empty = false;
                break;
            }
        }
        if (!empty) return;
    }

    document.querySelectorAll('.column').forEach(column => {
        const colId = column.dataset.columnId;
        state[colId] = [];
        column.querySelectorAll('.card-text').forEach(card => {
            state[colId].push(card.textContent);
        });
    });
    saveState();
}

function saveState() {
    localStorage.setItem('trelloState', JSON.stringify(state));
}

function renderAll() {
    for (const colId in state) {
        renderColumn(colId);
    }
}

function renderColumn(colId) {
    const container = document.querySelector(`[data-column-id="${colId}"] .cards-container`);
    container.innerHTML = '';

    state[colId].forEach((text, index) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.draggable = true;
        card.dataset.columnId = colId;
        card.dataset.index = index;

        const textDiv = document.createElement('div');
        textDiv.className = 'card-text';
        textDiv.textContent = text;

        const deleteBtn = document.createElement('span');
        deleteBtn.className = 'delete-btn';
        deleteBtn.textContent = 'x';

        card.append(textDiv, deleteBtn);

        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            state[colId].splice(index, 1);
            saveState();
            renderColumn(colId);
        });

        card.addEventListener('dragstart', () => {
            draggedCard = card;
            card.style.opacity = '0.4';
        });

        card.addEventListener('dragend', () => {
            card.style.opacity = '1';
            draggedCard = null;
        });

        container.append(card);
    });
}

board.addEventListener('click', (e) => {
    const btn = e.target;
    if (!btn.classList.contains('add-card-btn')) return;
    if (document.querySelector('.add-card-form')) return;

    const column = btn.closest('.column');
    const container = column.querySelector('.cards-container');

    btn.style.display = 'none';

    const form = document.createElement('div');
    form.className = 'add-card-form';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'add-card-input';
    input.placeholder = 'Enter a title for this card...';

    const submitBtn = document.createElement('button');
    submitBtn.className = 'add-card-submit';
    submitBtn.textContent = 'Add Card';

    form.append(input, submitBtn);
    container.append(form);
    input.focus();

    const submit = () => {
        const text = input.value.trim();
        if (text !== '') {
            state[column.dataset.columnId].push(text);
            saveState();
            renderColumn(column.dataset.columnId);
        }
        form.remove();
        btn.style.display = 'block';
    };

    submitBtn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        submit();
    });

    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            submit();
        }
    });
});

document.addEventListener('click', (e) => {
    const form = document.querySelector('.add-card-form');
    if (!form) return;
    if (e.target.closest('.add-card-form')) return;
    if (e.target.classList.contains('add-card-btn')) return;

    const input = form.querySelector('input');
    const column = form.closest('.column');
    const addBtn = column.querySelector('.add-card-btn');
    const text = input.value.trim();

    if (text !== '') {
        state[column.dataset.columnId].push(text);
        saveState();
        renderColumn(column.dataset.columnId);
    }

    form.remove();
    addBtn.style.display = 'block';
});

document.querySelectorAll('.cards-container').forEach(container => {
    container.addEventListener('dragover', (e) => {
        e.preventDefault();

        const mouseY = e.clientY;
        let afterCard = null;
        let closest = -Infinity;

        container.querySelectorAll('.card').forEach(card => {
            if (card === draggedCard) return;
            const box = card.getBoundingClientRect();
            const offset = mouseY - box.top - box.height / 2;
            if (offset < 0 && offset > closest) {
                closest = offset;
                afterCard = card;
            }
        });

        if (afterCard) {
            container.insertBefore(placeholder, afterCard);
        } else {
            container.append(placeholder);
        }
    });

    container.addEventListener('drop', (e) => {
        e.preventDefault();
        if (!draggedCard) return;

        const columnId = container.closest('.column').dataset.columnId;
        const oldColumnId = draggedCard.dataset.columnId;
        const oldIndex = parseInt(draggedCard.dataset.index);
        const text = draggedCard.querySelector('.card-text').textContent;

        const mouseY = e.clientY;
        let afterCard = null;
        let closest = -Infinity;

        container.querySelectorAll('.card').forEach(card => {
            if (card === draggedCard) return;
            const box = card.getBoundingClientRect();
            const offset = mouseY - box.top - box.height / 2;
            if (offset < 0 && offset > closest) {
                closest = offset;
                afterCard = card;
            }
        });

        state[oldColumnId].splice(oldIndex, 1);

        if (afterCard) {
            const targetIndex = parseInt(afterCard.dataset.index);
            state[columnId].splice(targetIndex, 0, text);
        } else {
            state[columnId].push(text);
        }

        saveState();
        renderAll();
        placeholder.remove();
    });
});

loadState();
renderAll();