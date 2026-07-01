// --- SQLForge Application Engine ---

// --- State Model ---
let state = {
  tables: [],
  selectedTableId: null,
  dragState: {
    isDragging: false,
    tableId: null,
    startX: 0,
    startY: 0,
    initialX: 0,
    initialY: 0
  }
};

// --- Mock Data Dictionaries ---
const MOCK_NAMES = ["Alexander Wright", "Sophia Martinez", "Liam Henderson", "Olivia Chen", "Noah Fitzpatrick", "Emma Kowalski", "Jackson Miller", "Ava Johansson", "Lucas Vance", "Isabella Santos", "Mason Reed", "Mia O'Connor", "Ethan Vance", "Amelia Dupont", "Oliver Kim", "Charlotte Becker", "Logan Miller", "Harper Bailey", "Jacob Nielsen", "Aria Romano"];
const MOCK_DOMAINS = ["example.com", "devmail.net", "dbtest.org", "codemail.io", "cloudmail.com"];
const MOCK_SENTENCES = ["Optimized database structures speed up application logic.", "Interactive schema visualizers improve codebase comprehension.", "Always run index queries on foreign key links.", "Maintain normalized relational schemas where possible.", "Design beautiful user interfaces with dark gradients.", "The SQL SELECT statement retrieves structured rows.", "Foreign keys enforce referential data integrity.", "A database transaction is atomic and isolated."];

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  setupWorkspace();
  setupCanvasDragging();
  bindUIEvents();
  loadSampleSchema();
});

// --- Sample Schema Loader ---
function loadSampleSchema() {
  state.tables = [
    {
      id: 'users',
      name: 'users',
      x: 100,
      y: 120,
      fields: [
        { name: 'id', type: 'INT', mockType: 'index', isPk: true, isFk: false, fkRef: null },
        { name: 'full_name', type: 'VARCHAR', mockType: 'name', isPk: false, isFk: false, fkRef: null },
        { name: 'email', type: 'VARCHAR', mockType: 'email', isPk: false, isFk: false, fkRef: null },
        { name: 'created_at', type: 'DATE', mockType: 'date', isPk: false, isFk: false, fkRef: null }
      ]
    },
    {
      id: 'orders',
      name: 'orders',
      x: 450,
      y: 150,
      fields: [
        { name: 'order_id', type: 'INT', mockType: 'index', isPk: true, isFk: false, fkRef: null },
        { name: 'user_id', type: 'INT', mockType: 'index', isPk: false, isFk: true, fkRef: { table: 'users', field: 'id' } },
        { name: 'total_amount', type: 'DECIMAL', mockType: 'price', isPk: false, isFk: false, fkRef: null },
        { name: 'purchase_date', type: 'DATE', mockType: 'date', isPk: false, isFk: false, fkRef: null }
      ]
    }
  ];

  renderSchema();
}

// --- Canvas Workspace Settings ---
function setupWorkspace() {
  const canvasArea = document.getElementById('canvas-area');
  
  // Track workspace resize to update SVG boundaries
  const resizeObserver = new ResizeObserver(() => {
    updateConnections();
  });
  resizeObserver.observe(canvasArea);
}

// --- Event Bindings ---
function bindUIEvents() {
  // Actions
  document.getElementById('btn-add-table').addEventListener('click', createNewTable);
  
  // Import DDL Modal Trigger
  const btnImport = document.getElementById('btn-import-ddl');
  const modalImport = document.getElementById('modal-import');
  
  btnImport.addEventListener('click', () => {
    modalImport.classList.remove('hidden');
    document.getElementById('import-sql-code').focus();
  });

  document.getElementById('btn-close-import').addEventListener('click', () => modalImport.classList.add('hidden'));
  document.getElementById('btn-cancel-import').addEventListener('click', () => modalImport.classList.add('hidden'));
  document.getElementById('btn-run-import').addEventListener('click', handleSQLImport);

  // Export Modal Triggers
  const btnExport = document.getElementById('btn-export-all');
  const modalExport = document.getElementById('modal-export');

  btnExport.addEventListener('click', () => {
    modalExport.classList.remove('hidden');
    loadExportTab('export-ddl');
  });

  document.getElementById('btn-close-export').addEventListener('click', () => modalExport.classList.add('hidden'));

  // Export tabs
  const exportTabs = document.querySelectorAll('.export-tab');
  exportTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      exportTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      loadExportTab(tab.getAttribute('data-tab'));
    });
  });

  // Copy Code
  document.getElementById('btn-copy-code').addEventListener('click', handleCopyCode);
  
  // Download SQL File
  document.getElementById('btn-download-sql').addEventListener('click', handleDownloadSQL);

  // Close Properties sidebar
  document.getElementById('btn-close-properties').addEventListener('click', () => {
    document.getElementById('sidebar-properties').classList.add('hidden');
    deselectAllTables();
  });

  // Table Configuration field edit actions
  document.getElementById('edit-table-name').addEventListener('input', handleRenameTable);
  document.getElementById('field-add-form').addEventListener('submit', handleAddField);
  document.getElementById('btn-delete-table').addEventListener('click', handleDeleteSelectedTable);

  // Mock Generation Trigger
  document.getElementById('btn-generate-mock').addEventListener('click', () => {
    modalExport.classList.remove('hidden');
    // Set active tab to mock
    exportTabs.forEach(t => t.classList.remove('active'));
    document.querySelector('.export-tab[data-tab="export-mock"]').classList.add('active');
    loadExportTab('export-mock');
  });

  // Conditional foreign key selects show
  const fkCheckbox = document.getElementById('new-field-pk');
  const fkRefCheckbox = document.getElementById('new-field-fk');
  const fkConfigWrapper = document.getElementById('fk-config-wrapper');

  fkRefCheckbox.addEventListener('change', () => {
    if (fkRefCheckbox.checked) {
      fkConfigWrapper.classList.remove('hidden');
      populateFKDropdowns();
    } else {
      fkConfigWrapper.classList.add('hidden');
    }
  });

  // Handle foreign key selector changes (to list fields when table changes)
  document.getElementById('new-field-fk-ref-table').addEventListener('change', (e) => {
    populateFKRefFields(e.target.value);
  });
}

// --- Canvas Coordinate Dragging ---
function setupCanvasDragging() {
  const layer = document.getElementById('canvas-area');

  layer.addEventListener('mousemove', (e) => {
    if (!state.dragState.isDragging) return;
    
    // Calculate new position
    const dx = e.clientX - state.dragState.startX;
    const dy = e.clientY - state.dragState.startY;

    const table = state.tables.find(t => t.id === state.dragState.tableId);
    if (table) {
      // Snap grid limits or keep bounds
      table.x = Math.max(10, state.dragState.initialX + dx);
      table.y = Math.max(10, state.dragState.initialY + dy);
      
      // Update DOM element coordinate instantly
      const el = document.querySelector(`.er-table-card[data-id="${table.id}"]`);
      if (el) {
        el.style.left = `${table.x}px`;
        el.style.top = `${table.y}px`;
      }

      // Recalculate connection paths
      updateConnections();
    }
  });

  layer.addEventListener('mouseup', () => {
    if (state.dragState.isDragging) {
      state.dragState.isDragging = false;
      state.dragState.tableId = null;
    }
  });

  layer.addEventListener('mouseleave', () => {
    if (state.dragState.isDragging) {
      state.dragState.isDragging = false;
      state.dragState.tableId = null;
    }
  });
}

// --- Schema Renderer ---
function renderSchema() {
  const container = document.getElementById('tables-layer');
  container.innerHTML = '';

  const hintMsg = document.getElementById('canvas-hint');
  hintMsg.classList.toggle('hidden', state.tables.length > 0);

  state.tables.forEach(table => {
    const card = createTableCardElement(table);
    container.appendChild(card);
  });

  updateConnections();
  renderLeftSidebarSummary();
}

function createTableCardElement(table) {
  const card = document.createElement('div');
  card.className = `er-table-card ${state.selectedTableId === table.id ? 'selected' : ''}`;
  card.style.left = `${table.x}px`;
  card.style.top = `${table.y}px`;
  card.setAttribute('data-id', table.id);

  // Build card body
  let fieldsHtml = '';
  table.fields.forEach(field => {
    let keyIcon = '';
    if (field.isPk) {
      keyIcon = `<span class="key-icon pk-icon" title="Primary Key">🔑</span>`;
    } else if (field.isFk) {
      keyIcon = `<span class="key-icon fk-icon" title="Foreign Key to ${field.fkRef.table}.${field.fkRef.field}">🔗</span>`;
    }

    fieldsHtml += `
      <li class="table-card-field">
        <div class="field-label">
          ${keyIcon}
          <span>${escapeHTML(field.name)}</span>
        </div>
        <span class="field-type">${field.type}</span>
      </li>
    `;
  });

  card.innerHTML = `
    <div class="table-card-header">
      <h4>${escapeHTML(table.name)}</h4>
      <span class="fields-count">${table.fields.length}</span>
    </div>
    <ul class="table-card-fields">
      ${fieldsHtml}
    </ul>
  `;

  // Drag listeners
  card.addEventListener('mousedown', (e) => {
    // Prevent drag triggers when clicking input/buttons inside headers
    if (e.target.tagName === 'BUTTON') return;

    selectTable(table.id);

    state.dragState.isDragging = true;
    state.dragState.tableId = table.id;
    state.dragState.startX = e.clientX;
    state.dragState.startY = e.clientY;
    state.dragState.initialX = table.x;
    state.dragState.initialY = table.y;

    e.stopPropagation();
  });

  return card;
}

// --- Connections Rendering (SVG Bezier Paths) ---
function updateConnections() {
  const svg = document.getElementById('connections-svg');
  // Clear paths
  svg.querySelectorAll('path').forEach(p => p.remove());

  state.tables.forEach(table => {
    table.fields.forEach(field => {
      if (field.isFk && field.fkRef) {
        const refTable = state.tables.find(t => t.id === field.fkRef.table);
        if (refTable) {
          drawBezierConnection(table, refTable, svg);
        }
      }
    });
  });
}

function drawBezierConnection(fromTable, toTable, svg) {
  // Find card dimensions
  const fromEl = document.querySelector(`.er-table-card[data-id="${fromTable.id}"]`);
  const toEl = document.querySelector(`.er-table-card[data-id="${toTable.id}"]`);

  if (!fromEl || !toEl) return;

  const w1 = fromEl.offsetWidth;
  const h1 = fromEl.offsetHeight;
  const w2 = toEl.offsetWidth;
  const h2 = toEl.offsetHeight;

  // Center coordinate math
  const x1_mid = fromTable.x + w1 / 2;
  const y1_mid = fromTable.y + h1 / 2;
  const x2_mid = toTable.x + w2 / 2;
  const y2_mid = toTable.y + h2 / 2;

  // Determine closest borders to connect
  let fromX, fromY, toX, toY;

  if (x1_mid + w1/2 < x2_mid - w2/2) {
    // table 1 is left of table 2
    fromX = fromTable.x + w1;
    fromY = y1_mid;
    toX = toTable.x;
    toY = y2_mid;
  } else if (x1_mid - w1/2 > x2_mid + w2/2) {
    // table 1 is right of table 2
    fromX = fromTable.x;
    fromY = y1_mid;
    toX = toTable.x + w2;
    toY = y2_mid;
  } else {
    // vertical relationship
    fromX = x1_mid;
    fromY = fromTable.y + (y1_mid < y2_mid ? h1 : 0);
    toX = x2_mid;
    toY = toTable.y + (y1_mid < y2_mid ? 0 : h2);
  }

  // Draw smooth path curves
  const dx = Math.abs(toX - fromX) * 0.5;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  
  // Path string curves C x1 y1 x2 y2
  let d = `M ${fromX} ${fromY} C ${fromX + (fromX < toX ? dx : -dx)} ${fromY} ${toX - (fromX < toX ? dx : -dx)} ${toY} ${toX} ${toY}`;
  path.setAttribute('d', d);
  path.setAttribute('marker-end', 'url(#crowfoot-many)');
  
  svg.appendChild(path);
}

// --- Tables list selection ---
function selectTable(id) {
  state.selectedTableId = id;

  // Update classes
  document.querySelectorAll('.er-table-card').forEach(card => {
    card.classList.toggle('selected', card.getAttribute('data-id') === id);
  });

  document.querySelectorAll('.quick-list li').forEach(item => {
    item.classList.toggle('active', item.getAttribute('data-id') === id);
  });

  // Open property panel
  showTablePropertiesPanel(id);
}

function deselectAllTables() {
  state.selectedTableId = null;
  document.querySelectorAll('.er-table-card').forEach(card => card.classList.remove('selected'));
  document.querySelectorAll('.quick-list li').forEach(item => item.classList.remove('active'));
}

// --- Table Properties Editor Panel ---
function showTablePropertiesPanel(id) {
  const panel = document.getElementById('sidebar-properties');
  const table = state.tables.find(t => t.id === id);

  if (!table) {
    panel.classList.add('hidden');
    return;
  }

  panel.classList.remove('hidden');

  // Load properties
  document.getElementById('edit-table-name').value = table.name;
  
  // Render fields list with deletes
  const list = document.getElementById('properties-fields-list');
  list.innerHTML = '';

  table.fields.forEach((field, index) => {
    const li = document.createElement('li');
    li.className = 'properties-field-item';
    
    let keyBadge = '';
    if (field.isPk) keyBadge = '🔑 ';
    if (field.isFk) keyBadge = '🔗 ';

    li.innerHTML = `
      <div class="field-info">
        <span class="field-name">${keyBadge}${escapeHTML(field.name)}</span>
        <span class="field-meta">${field.type}</span>
      </div>
      <button class="delete-field-btn" data-index="${index}" title="Remove Field">×</button>
    `;

    li.querySelector('.delete-field-btn').addEventListener('click', (e) => {
      const idx = parseInt(e.target.getAttribute('data-index'));
      handleDeleteField(id, idx);
    });

    list.appendChild(li);
  });
}

function handleRenameTable(e) {
  const newName = e.target.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!newName || !state.selectedTableId) return;

  const table = state.tables.find(t => t.id === state.selectedTableId);
  if (table) {
    const oldId = table.id;
    table.name = newName;
    table.id = newName;
    state.selectedTableId = newName;

    // Cascade foreign key reference shifts
    state.tables.forEach(t => {
      t.fields.forEach(f => {
        if (f.isFk && f.fkRef && f.fkRef.table === oldId) {
          f.fkRef.table = newName;
        }
      });
    });

    // Update DOM attribute
    const card = document.querySelector(`.er-table-card[data-id="${oldId}"]`);
    if (card) card.setAttribute('data-id', newName);

    renderSchema();
    selectTable(newName);
  }
}

function handleAddField(e) {
  e.preventDefault();
  const nameInput = document.getElementById('new-field-name');
  const typeSelect = document.getElementById('new-field-type');
  const mockSelect = document.getElementById('new-field-mock');
  const pkCheck = document.getElementById('new-field-pk');
  const fkCheck = document.getElementById('new-field-fk');

  const name = nameInput.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!name || !state.selectedTableId) return;

  const table = state.tables.find(t => t.id === state.selectedTableId);
  if (!table) return;

  // Check duplicate
  if (table.fields.some(f => f.name === name)) {
    alert("Column already exists in this table.");
    return;
  }

  // FK configs
  let fkRef = null;
  if (fkCheck.checked) {
    const refTable = document.getElementById('new-field-fk-ref-table').value;
    const refField = document.getElementById('new-field-fk-ref-field').value;
    fkRef = { table: refTable, field: refField };
  }

  const newField = {
    name: name,
    type: typeSelect.value,
    mockType: mockSelect.value,
    isPk: pkCheck.checked,
    isFk: fkCheck.checked,
    fkRef: fkRef
  };

  table.fields.push(newField);
  
  // Reset form inputs
  nameInput.value = '';
  pkCheck.checked = false;
  fkCheck.checked = false;
  document.getElementById('fk-config-wrapper').classList.add('hidden');

  renderSchema();
  showTablePropertiesPanel(state.selectedTableId);
}

function handleDeleteField(tableId, fieldIndex) {
  const table = state.tables.find(t => t.id === tableId);
  if (table) {
    table.fields.splice(fieldIndex, 1);
    renderSchema();
    showTablePropertiesPanel(tableId);
  }
}

function handleDeleteSelectedTable() {
  if (!state.selectedTableId) return;
  const idToDelete = state.selectedTableId;
  
  // Remove relationships referencing this table
  state.tables.forEach(t => {
    t.fields.forEach(f => {
      if (f.isFk && f.fkRef && f.fkRef.table === idToDelete) {
        f.isFk = false;
        f.fkRef = null;
      }
    });
  });

  state.tables = state.tables.filter(t => t.id !== idToDelete);
  deselectAllTables();
  document.getElementById('sidebar-properties').classList.add('hidden');
  renderSchema();
}

function createNewTable() {
  const defaultId = `table_${Date.now().toString().slice(-4)}`;
  const newTable = {
    id: defaultId,
    name: defaultId,
    x: 150 + (state.tables.length * 40) % 200,
    y: 150 + (state.tables.length * 40) % 200,
    fields: [
      { name: 'id', type: 'INT', mockType: 'index', isPk: true, isFk: false, fkRef: null }
    ]
  };

  state.tables.push(newTable);
  renderSchema();
  selectTable(defaultId);
}

// --- Sidebar Summary Lists ---
function renderLeftSidebarSummary() {
  const list = document.getElementById('tables-quick-list');
  list.innerHTML = '';

  document.getElementById('tables-count').textContent = state.tables.length;

  state.tables.forEach(table => {
    const li = document.createElement('li');
    li.textContent = table.name;
    li.setAttribute('data-id', table.id);
    if (table.id === state.selectedTableId) {
      li.className = 'active';
    }

    li.addEventListener('click', () => {
      selectTable(table.id);
    });

    list.appendChild(li);
  });
}

// --- FK Form dropdown controllers ---
function populateFKDropdowns() {
  const tableSelect = document.getElementById('new-field-fk-ref-table');
  tableSelect.innerHTML = '';

  // Select all tables except active selected table
  const otherTables = state.tables.filter(t => t.id !== state.selectedTableId);
  
  if (otherTables.length === 0) {
    const option = document.createElement('option');
    option.textContent = 'No other tables exist';
    option.disabled = true;
    tableSelect.appendChild(option);
    return;
  }

  otherTables.forEach(t => {
    const opt = document.createElement('option');
    opt.value = t.id;
    opt.textContent = t.name;
    tableSelect.appendChild(opt);
  });

  // Populate first available referenced table fields
  populateFKRefFields(otherTables[0].id);
}

function populateFKRefFields(targetTableId) {
  const fieldSelect = document.getElementById('new-field-fk-ref-field');
  fieldSelect.innerHTML = '';

  const table = state.tables.find(t => t.id === targetTableId);
  if (table) {
    table.fields.forEach(f => {
      const opt = document.createElement('option');
      opt.value = f.name;
      opt.textContent = f.name;
      fieldSelect.appendChild(opt);
    });
  }
}

// --- SQL DDL Parser ---
function handleSQLImport() {
  const sql = document.getElementById('import-sql-code').value;
  if (!sql.trim()) return;

  try {
    const parsedTables = parseSQLDDL(sql);
    if (parsedTables.length === 0) {
      alert("No tables could be parsed. Check DDL syntax.");
      return;
    }

    // Grid layout placements
    let col = 0;
    let row = 0;
    parsedTables.forEach(table => {
      table.x = 100 + col * 260;
      table.y = 120 + row * 220;
      
      col++;
      if (col > 2) {
        col = 0;
        row++;
      }
    });

    state.tables = parsedTables;
    renderSchema();
    document.getElementById('modal-import').classList.add('hidden');
    deselectAllTables();
  } catch(err) {
    console.error("SQL parsing error:", err);
    alert("Error parsing SQL. Please verify syntax structure.");
  }
}

function parseSQLDDL(sql) {
  const tables = [];
  
  // Clean comments and clean blocks
  const cleanSql = sql
    .replace(/--.*$/gm, '') // single-line comments
    .replace(/\/\*[\s\S]*?\*\//g, '') // multi-line comments
    .replace(/\s+/g, ' '); // collapse whitespaces

  // CREATE TABLE regex match
  const createTableRegex = /CREATE\s+TABLE\s+([a-zA-Z0-9_]+)\s*\(([^;]+)\)/gi;
  let match;

  while ((match = createTableRegex.exec(cleanSql)) !== null) {
    const tableName = match[1].toLowerCase();
    const columnsBody = match[2];
    
    const tableObj = {
      id: tableName,
      name: tableName,
      x: 0,
      y: 0,
      fields: []
    };

    // Split columns by comma, but bypass parens e.g. VARCHAR(100), DECIMAL(10,2)
    const columns = splitSQLFields(columnsBody);
    
    columns.forEach(colStr => {
      const parts = colStr.trim().split(/\s+/);
      if (parts.length < 2) return;

      const colName = parts[0].toLowerCase();
      
      // Check table constraints like PRIMARY KEY (id) or FOREIGN KEY
      if (colName === 'primary' && parts[1]?.toLowerCase() === 'key') {
        // extract keys inside bracket e.g. PRIMARY KEY(id)
        const pkCol = colStr.match(/\(([^)]+)\)/);
        if (pkCol) {
          const pkName = pkCol[1].trim().toLowerCase();
          const field = tableObj.fields.find(f => f.name === pkName);
          if (field) field.isPk = true;
        }
        return;
      }

      if (colName === 'foreign' && parts[1]?.toLowerCase() === 'key') {
        // e.g. FOREIGN KEY (user_id) REFERENCES users(id)
        const fkMatch = colStr.match(/foreign\s+key\s*\(([^)]+)\)\s*references\s*([a-zA-Z0-9_]+)\s*\(([^)]+)\)/i);
        if (fkMatch) {
          const col = fkMatch[1].trim().toLowerCase();
          const refTbl = fkMatch[2].trim().toLowerCase();
          const refCol = fkMatch[3].trim().toLowerCase();
          
          const field = tableObj.fields.find(f => f.name === col);
          if (field) {
            field.isFk = true;
            field.fkRef = { table: refTbl, field: refCol };
          }
        }
        return;
      }

      // Normal column parser
      const typeStr = parts[1].toUpperCase();
      
      let isPk = colStr.toLowerCase().includes('primary key');
      let isFk = false;
      let fkRef = null;

      // Check inline reference syntax e.g. user_id INT REFERENCES users(id)
      const refMatch = colStr.match(/references\s+([a-zA-Z0-9_]+)\s*\(\s*([a-zA-Z0-9_]+)\s*\)/i);
      if (refMatch) {
        isFk = true;
        fkRef = { table: refMatch[1].trim().toLowerCase(), field: refMatch[2].trim().toLowerCase() };
      }

      // Map basic types for generator
      let mockType = 'index';
      if (colName.includes('name')) mockType = 'name';
      else if (colName.includes('email')) mockType = 'email';
      else if (colName.includes('date') || colName.includes('time')) mockType = 'date';
      else if (colName.includes('uuid')) mockType = 'uuid';
      else if (colName.includes('price') || colName.includes('amount') || colName.includes('total')) mockType = 'price';
      else if (colName.includes('desc') || colName.includes('content') || colName.includes('text')) mockType = 'sentence';
      else if (typeStr.includes('BOOL')) mockType = 'boolean';

      tableObj.fields.push({
        name: colName,
        type: typeStr.split('(')[0], // e.g. VARCHAR(100) -> VARCHAR
        mockType: mockType,
        isPk: isPk,
        isFk: isFk,
        fkRef: fkRef
      });
    });

    tables.push(tableObj);
  }

  return tables;
}

function splitSQLFields(fieldsStr) {
  const result = [];
  let bracketDepth = 0;
  let currentField = '';

  for (let i = 0; i < fieldsStr.length; i++) {
    const char = fieldsStr[i];
    if (char === '(') bracketDepth++;
    if (char === ')') bracketDepth--;

    if (char === ',' && bracketDepth === 0) {
      result.push(currentField);
      currentField = '';
    } else {
      currentField += char;
    }
  }
  
  if (currentField.trim()) {
    result.push(currentField);
  }

  return result;
}

// --- Export Modals & Code Loading ---
function loadExportTab(tabName) {
  const output = document.getElementById('export-code-block');
  const title = document.getElementById('export-modal-title');
  const rowCount = parseInt(document.getElementById('mock-rows').value) || 50;

  let codeText = '';
  
  if (tabName === 'export-ddl') {
    title.textContent = 'Export Schema SQL DDL';
    codeText = generateDDLCode();
  } else if (tabName === 'export-mock') {
    title.textContent = `Generate Mock Data (${rowCount} rows)`;
    codeText = generateMockInsertCode(rowCount);
  } else if (tabName === 'export-json') {
    title.textContent = `Generate Mock Data JSON (${rowCount} rows)`;
    codeText = generateMockJSONCode(rowCount);
  }

  output.textContent = codeText;
}

function generateDDLCode() {
  let sql = '-- SQLForge Export DDL Database Schema\n\n';
  
  state.tables.forEach(table => {
    sql += `CREATE TABLE ${table.name} (\n`;
    
    const lines = [];
    table.fields.forEach(field => {
      let line = `  ${field.name} ${field.type}`;
      if (field.isPk) line += ' PRIMARY KEY';
      lines.push(line);
    });

    // Append foreign key constraints
    table.fields.forEach(field => {
      if (field.isFk && field.fkRef) {
        lines.push(`  FOREIGN KEY (${field.name}) REFERENCES ${field.fkRef.table}(${field.fkRef.field})`);
      }
    });

    sql += lines.join(',\n');
    sql += '\n);\n\n';
  });

  return sql;
}

// --- Procedural Mock Data Generation Loops ---
function generateMockInsertCode(rowCount) {
  let sql = `-- SQLForge Procedural Mock Inserts\n-- Total rows: ${rowCount} per table\n\n`;

  // Sort tables to prevent FK insertion conflicts (e.g. PK tables first)
  const sorted = sortTablesByDependencies();

  sorted.forEach(table => {
    sql += `-- Seed data for table "${table.name}"\n`;
    
    // Generate raw keys to map foreign references (e.g. valid user IDs)
    const primaryKeyValues = generateTableMockPks(table, rowCount);

    for (let i = 0; i < rowCount; i++) {
      const cols = [];
      const vals = [];

      table.fields.forEach(field => {
        cols.push(field.name);
        
        let val = '';
        if (field.isPk) {
          val = primaryKeyValues[i];
        } else if (field.isFk && field.fkRef) {
          // Resolve reference table PK list to generate a valid FK match!
          const refTable = state.tables.find(t => t.id === field.fkRef.table);
          const refVals = generateTableMockPks(refTable, rowCount);
          val = refVals[Math.floor(Math.random() * refVals.length)];
        } else {
          val = generateMockValue(field.mockType, i);
        }

        // Format SQL string types
        if (typeof val === 'string') {
          vals.push(`'${val.replace(/'/g, "''")}'`);
        } else if (val === null) {
          vals.push('NULL');
        } else {
          vals.push(val);
        }
      });

      sql += `INSERT INTO ${table.name} (${cols.join(', ')}) VALUES (${vals.join(', ')});\n`;
    }
    sql += '\n';
  });

  return sql;
}

function generateMockJSONCode(rowCount) {
  const jsonOutput = {};
  const sorted = sortTablesByDependencies();

  sorted.forEach(table => {
    const list = [];
    const primaryKeyValues = generateTableMockPks(table, rowCount);

    for (let i = 0; i < rowCount; i++) {
      const row = {};
      table.fields.forEach(field => {
        if (field.isPk) {
          row[field.name] = primaryKeyValues[i];
        } else if (field.isFk && field.fkRef) {
          const refTable = state.tables.find(t => t.id === field.fkRef.table);
          const refVals = generateTableMockPks(refTable, rowCount);
          row[field.name] = refVals[Math.floor(Math.random() * refVals.length)];
        } else {
          row[field.name] = generateMockValue(field.mockType, i);
        }
      });
      list.push(row);
    }
    jsonOutput[table.name] = list;
  });

  return JSON.stringify(jsonOutput, null, 2);
}

// Map mock values
function generateMockValue(type, index) {
  switch (type) {
    case 'index':
      return index + 1;
    case 'name':
      return MOCK_NAMES[index % MOCK_NAMES.length];
    case 'email':
      const name = MOCK_NAMES[index % MOCK_NAMES.length].toLowerCase().replace(/\s+/g, '.');
      const domain = MOCK_DOMAINS[index % MOCK_DOMAINS.length];
      return `${name}@${domain}`;
    case 'date':
      // Random date in 2026
      const month = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0');
      const day = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0');
      return `2026-${month}-${day}`;
    case 'uuid':
      return 'f81d4fae-7dec-11d0-a765-' + String(100000000000 + index); // Mock UUID v4 format
    case 'price':
      return parseFloat((Math.random() * 350 + 15).toFixed(2));
    case 'sentence':
      return MOCK_SENTENCES[Math.floor(Math.random() * MOCK_SENTENCES.length)];
    case 'boolean':
      return Math.random() > 0.4;
    default:
      return null;
  }
}

// Generate deterministic primary key pools (to link FKs reliably)
function generateTableMockPks(table, count) {
  const pks = [];
  const pkField = table.fields.find(f => f.isPk);

  for (let i = 0; i < count; i++) {
    if (pkField) {
      pks.push(generateMockValue(pkField.mockType, i));
    } else {
      pks.push(i + 1);
    }
  }

  return pks;
}

// Dependency topological sort algorithm (ensure table users inserts before table orders)
function sortTablesByDependencies() {
  const visited = new Set();
  const sorted = [];

  function visit(table) {
    if (visited.has(table.id)) return;
    visited.add(table.id);

    // Look for outward dependencies (tables this table points to)
    table.fields.forEach(field => {
      if (field.isFk && field.fkRef) {
        const depTable = state.tables.find(t => t.id === field.fkRef.table);
        if (depTable) {
          visit(depTable);
        }
      }
    });

    sorted.push(table);
  }

  state.tables.forEach(table => visit(table));
  return sorted;
}

// --- File Handling Actions ---
function handleCopyCode() {
  const text = document.getElementById('export-code-block').textContent;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById('btn-copy-code');
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = 'Copy to Clipboard';
    }, 1500);
  });
}

function handleDownloadSQL() {
  const text = document.getElementById('export-code-block').textContent;
  
  const isDdl = document.querySelector('.export-tab[data-tab="export-ddl"]').classList.contains('active');
  const isJson = document.querySelector('.export-tab[data-tab="export-json"]').classList.contains('active');
  
  let filename = 'mock_inserts.sql';
  let mimeType = 'text/plain';

  if (isDdl) filename = 'schema_ddl.sql';
  if (isJson) {
    filename = 'mock_data.json';
    mimeType = 'application/json';
  }

  const blob = new Blob([text], { type: mimeType });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// --- Utility Helpers ---
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}
