// The 'Conditions' editor in the finding form: tables you can insert, resize, align and shade.

// ==================== RICH TEXT EDITOR & MOVABLE / RESIZABLE TABLE ENGINE ====================
function formatRichText(command, value = null) {
  document.execCommand(command, false, value);
  document.getElementById('f_condition').focus();
}

function insertTableIntoEditor() {
  const tableHtml = '<table border="1" style="width:300px; margin:10px auto 10px 0; border-collapse:collapse; table-layout:fixed;"><thead><tr style="background:#f8fafc;"><th>Header 1</th><th>Header 2</th></tr></thead><tbody><tr><td>Data 1</td><td>Data 2</td></tr></tbody></table><p><br></p>';
  document.getElementById('f_condition').focus();
  document.execCommand('insertHTML', false, tableHtml);
  setTimeout(() => {
    applyResizersToTables();
  }, 20);
}

function getSelectedTable() {
  const editor = document.getElementById('f_condition');
  return editor.querySelector('table.selected-table') || editor.querySelector('table');
}

function applyResizersToTables() {
  const editor = document.getElementById('f_condition');
  if (!editor) return;

  const tables = editor.querySelectorAll('table');
  tables.forEach(table => {
    if (table.dataset.resizable === 'true') {
      // Ensure handles exist if missing
      if (!table.querySelector('.table-mover-handle')) {
        const handle = document.createElement('div');
        handle.className = 'table-mover-handle';
        handle.contentEditable = 'false';
        handle.textContent = 'TABLE (click to select)';
        table.insertBefore(handle, table.firstChild);
      }
      if (!table.querySelector('.table-resizer-corner')) {
        const corner = document.createElement('div');
        corner.className = 'table-resizer-corner';
        corner.contentEditable = 'false';
        table.appendChild(corner);
        attachWholeTableResizer(corner, table);
      }
      return;
    }

    table.dataset.resizable = 'true';
    table.style.position = 'relative';
    table.style.borderCollapse = 'collapse';
    table.style.tableLayout = 'fixed';
    if (!table.style.width) table.style.width = '300px';

    // 1. Mover Handle
    if (!table.querySelector('.table-mover-handle')) {
      const handle = document.createElement('div');
      handle.className = 'table-mover-handle';
      handle.contentEditable = 'false';
      handle.textContent = 'TABLE (click to select)';
      table.insertBefore(handle, table.firstChild);
    }

    // 2. Corner Resizer for whole table sizing
    if (!table.querySelector('.table-resizer-corner')) {
      const corner = document.createElement('div');
      corner.className = 'table-resizer-corner';
      corner.contentEditable = 'false';
      table.appendChild(corner);
      attachWholeTableResizer(corner, table);
    }

    // Click to select table
    table.addEventListener('mousedown', function(e) {
      editor.querySelectorAll('table').forEach(t => t.classList.remove('selected-table'));
      table.classList.add('selected-table');
    });

    const rows = table.rows;
    for (let r = 0; r < rows.length; r++) {
      const cells = rows[r].cells;
      for (let c = 0; c < cells.length; c++) {
        const cell = cells[c];
        cell.style.position = 'relative';

        if (!cell.querySelector('.col-resizer')) {
          const resizer = document.createElement('div');
          resizer.className = 'col-resizer';
          cell.appendChild(resizer);
          attachColumnResizer(resizer, cell);
        }
      }
    }
  });
}

function attachColumnResizer(resizer, cell) {
  let startX, startWidth;
  resizer.addEventListener('mousedown', function(e) {
    e.preventDefault();
    e.stopPropagation();
    startX = e.pageX;
    startWidth = cell.offsetWidth;
    resizer.classList.add('resizing');

    const editor = document.getElementById('f_condition');
    editor.setAttribute('contenteditable', 'false');

    function onMouseMove(moveEvent) {
      const diffX = moveEvent.pageX - startX;
      const newWidth = Math.max(30, startWidth + diffX);
      cell.style.width = newWidth + 'px';
      cell.style.minWidth = newWidth + 'px';
      cell.style.maxWidth = newWidth + 'px';
    }

    function onMouseUp() {
      resizer.classList.remove('resizing');
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      editor.setAttribute('contenteditable', 'true');
    }

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  });
}

function attachWholeTableResizer(corner, table) {
  let startX, startWidth;
  corner.addEventListener('mousedown', function(e) {
    e.preventDefault();
    e.stopPropagation();
    startX = e.pageX;
    startWidth = table.offsetWidth;

    const editor = document.getElementById('f_condition');
    editor.setAttribute('contenteditable', 'false');

    function onMouseMove(moveEvent) {
      const diffX = moveEvent.pageX - startX;
      const newWidth = Math.max(80, startWidth + diffX);
      table.style.width = newWidth + 'px';
      table.style.maxWidth = '100%';
    }

    function onMouseUp() {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      editor.setAttribute('contenteditable', 'true');
    }

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  });
}

function alignSelectedTable(dir) {
  const table = getSelectedTable();
  if (!table) { alert('Please select or click inside a table first.'); return; }
  
  if (dir === 'left') {
    table.style.marginLeft = '0';
    table.style.marginRight = 'auto';
  } else if (dir === 'center') {
    table.style.marginLeft = 'auto';
    table.style.marginRight = 'auto';
  } else if (dir === 'right') {
    table.style.marginLeft = 'auto';
    table.style.marginRight = '0';
  }
}

function sizeSelectedTable(val) {
  const table = getSelectedTable();
  if (!table) { alert('Please select or click inside a table first.'); return; }
  table.style.width = val;
}

// DELETE TABLE UTILITY
function deleteSelectedTable() {
  const table = getSelectedTable();
  if (!table) { alert('Please select or click inside a table first.'); return; }
  if (confirm('Delete this entire table?')) {
    table.remove();
  }
}

// PASTE LISTENER FOR WORD / EXCEL
document.getElementById('f_condition').addEventListener('paste', function(e) {
  setTimeout(() => {
    const editor = document.getElementById('f_condition');
    editor.querySelectorAll('table').forEach(tbl => {
      tbl.style.width = '300px';
      tbl.style.tableLayout = 'fixed';
      tbl.style.borderCollapse = 'collapse';
      tbl.querySelectorAll('th, td').forEach(c => {
        c.style.border = '1px solid #cbd5e1';
        c.style.padding = '8px';
      });
    });
    applyResizersToTables();
  }, 20);
});

function onEditorInput() {
  applyResizersToTables();
}

function tableAction(actionType) {
  const tbl = getSelectedTable();
  if (!tbl) { alert('Please click inside a table first.'); return; }

  const sel = window.getSelection();
  let cell = sel.anchorNode;
  while (cell && cell.nodeName !== 'TD' && cell.nodeName !== 'TH' && cell !== tbl) { cell = cell.parentNode; }

  if (actionType === 'addRow') {
    const row = cell && (cell.nodeName === 'TD' || cell.nodeName === 'TH') ? cell.closest('tr') : tbl.rows[tbl.rows.length - 1];
    const newRow = tbl.insertRow(row ? row.rowIndex + 1 : -1);
    const colCount = tbl.rows[0].cells.length;
    for (let i = 0; i < colCount; i++) {
      const c = newRow.insertCell();
      c.innerHTML = 'New Cell';
      c.style.border = '1px solid #cbd5e1';
      c.style.padding = '10px';
    }
  } else if (actionType === 'deleteRow') {
    if (tbl.rows.length > 1 && cell) {
      tbl.deleteRow(cell.closest('tr').rowIndex);
    } else {
      alert('Cannot delete the last row.');
    }
  } else if (actionType === 'addColumn') {
    const idx = cell && cell.cellIndex !== undefined ? cell.cellIndex + 1 : tbl.rows[0].cells.length;
    for (let i = 0; i < tbl.rows.length; i++) {
      const c = tbl.rows[i].insertCell(idx);
      c.innerHTML = i === 0 ? 'Header' : 'Data';
      c.style.border = '1px solid #cbd5e1';
      c.style.padding = '10px';
    }
  } else if (actionType === 'deleteColumn') {
    const colCount = tbl.rows[0].cells.length;
    if (colCount > 1 && cell) {
      const idx = cell.cellIndex;
      for (let i = 0; i < tbl.rows.length; i++) {
        tbl.rows[i].deleteCell(idx);
      }
    } else {
      alert('Cannot delete the last column.');
    }
  }
  tbl.removeAttribute('data-resizable');
  tbl.querySelectorAll('.col-resizer, .table-mover-handle, .table-resizer-corner').forEach(el => el.remove());
  applyResizersToTables();
}

// TABLE CELL SHADING (editor toolbar "Shade" button)
function tableLayout(action) {
  if (action !== 'shade') return;
  const sel = window.getSelection();
  let n = sel && sel.anchorNode;
  while (n && n.nodeName !== 'TD' && n.nodeName !== 'TH') n = n.parentNode;
  if (!n || !document.getElementById('f_condition').contains(n)) { alert('Click inside a table cell first, then press Shade.'); return; }
  n.style.background = n.style.background ? '' : '#eef2f7';
}
