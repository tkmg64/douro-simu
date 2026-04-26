const CELL_SIZE = 40;

const ROAD_TYPES = {
    'straight': {
        name: '直線道路',
        sizeDesc: '長さ 1.5',
        width: 1.5 * CELL_SIZE, // 60
        height: 1.5 * CELL_SIZE, // 60
        svg: `<svg viewBox="0 0 60 60" class="road-svg">
            <line x1="30" y1="0" x2="30" y2="60" stroke="transparent" stroke-width="32" pointer-events="stroke" stroke-linecap="round"/>
            <line x1="30" y1="0" x2="30" y2="60" stroke="currentColor" stroke-width="16" stroke-linecap="round" pointer-events="none"/>
            <line x1="30" y1="0" x2="30" y2="60" stroke="#f8fafc" stroke-width="2" stroke-dasharray="8 8" pointer-events="none"/>
        </svg>`
    },
    'curve': {
        name: '曲線道路',
        sizeDesc: '縦1.5 × 横1.5',
        width: 3 * CELL_SIZE, // 120
        height: 3 * CELL_SIZE, // 120
        svg: `<svg viewBox="0 0 120 120" class="road-svg">
            <polyline points="60,0 60,60 120,60" fill="none" stroke="transparent" stroke-width="32" pointer-events="stroke" stroke-linecap="round" stroke-linejoin="round"/>
            <polyline points="60,0 60,60 120,60" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>
            <polyline points="60,0 60,60 120,60" fill="none" stroke="#f8fafc" stroke-width="2" stroke-dasharray="8 8" stroke-linejoin="round" pointer-events="none"/>
        </svg>`
    },
    't-junction': {
        name: 'T字道路',
        sizeDesc: '縦3.0 × 横1.5',
        width: 3 * CELL_SIZE, // 120
        height: 3 * CELL_SIZE, // 120
        svg: `<svg viewBox="0 0 120 120" class="road-svg">
            <line x1="60" y1="0" x2="60" y2="120" stroke="transparent" stroke-width="32" pointer-events="stroke" stroke-linecap="round"/>
            <line x1="60" y1="60" x2="120" y2="60" stroke="transparent" stroke-width="32" pointer-events="stroke" stroke-linecap="round"/>
            <line x1="60" y1="0" x2="60" y2="120" stroke="currentColor" stroke-width="16" stroke-linecap="round" pointer-events="none"/>
            <line x1="60" y1="60" x2="120" y2="60" stroke="currentColor" stroke-width="16" stroke-linecap="round" pointer-events="none"/>
            <line x1="60" y1="0" x2="60" y2="120" stroke="#f8fafc" stroke-width="2" stroke-dasharray="8 8" pointer-events="none"/>
            <line x1="60" y1="60" x2="120" y2="60" stroke="#f8fafc" stroke-width="2" stroke-dasharray="8 8" pointer-events="none"/>
        </svg>`
    }
};

let pieces = [];
let selectedPiece = null;
let isDragging = false;
let dragOffset = { x: 0, y: 0 };
let currentZIndex = 100;

const PIECE_COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];
let nextColorIndex = 0;

const canvas = document.getElementById('canvas');
const paletteContainer = document.getElementById('palette');

// パレットの初期化
function initPalette() {
    Object.keys(ROAD_TYPES).forEach(type => {
        const data = ROAD_TYPES[type];
        
        const item = document.createElement('div');
        item.className = 'palette-item';
        item.dataset.type = type;
        
        const preview = document.createElement('div');
        preview.className = 'road-preview-container';
        preview.style.width = `${data.width}px`;
        preview.style.height = `${data.height}px`;
        preview.innerHTML = data.svg;
        
        const nameLabel = document.createElement('div');
        nameLabel.className = 'palette-item-name';
        nameLabel.textContent = data.name;

        const sizeLabel = document.createElement('div');
        sizeLabel.className = 'palette-item-size';
        sizeLabel.textContent = data.sizeDesc;
        
        item.appendChild(preview);
        item.appendChild(nameLabel);
        item.appendChild(sizeLabel);
        
        // パレットからキャンバスへドラッグ追加する処理
        item.addEventListener('mousedown', (e) => {
            const rect = canvas.getBoundingClientRect();
            // キャンバスの中心付近に配置
            const initialX = -rect.left + e.clientX - (data.width / 2);
            const initialY = -rect.top + e.clientY - (data.height / 2);
            
            const piece = createPiece(type, initialX, initialY);
            selectPiece(piece);
            
            // ドラッグ開始状態にする
            startDrag(piece, e);
        });

        paletteContainer.appendChild(item);
    });
}

function createPiece(type, x, y, rotation = 0) {
    const data = ROAD_TYPES[type];
    const el = document.createElement('div');
    el.className = 'road-piece';
    el.style.width = `${data.width}px`;
    el.style.height = `${data.height}px`;
    el.innerHTML = data.svg;
    
    // ランダムな色を割り当てる（つなぎ目をわかりやすくするため）
    el.style.color = PIECE_COLORS[nextColorIndex % PIECE_COLORS.length];
    nextColorIndex++;
    
    // スナップして配置 (10px単位に合わせることで微調整しやすくする)
    x = Math.round(x / 10) * 10;
    y = Math.round(y / 10) * 10;
    
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    if (rotation !== 0) {
        el.style.transform = `rotate(${rotation}deg)`;
    }
    
    const piece = {
        id: Date.now() + Math.random(),
        el: el,
        type: type,
        x: x,
        y: y,
        rotation: rotation
    };
    
    pieces.push(piece);
    canvas.appendChild(el);
    
    // 選択解除
    document.addEventListener('mousedown', (e) => {
        if (!e.target.closest('.road-piece') && !e.target.closest('.sidebar') && e.button === 0) {
            if (selectedPiece) {
                selectedPiece.element.classList.remove('selected');
                selectedPiece = null;
            }
        }
    });

    el.addEventListener('mousedown', (e) => {
        e.stopPropagation();
        selectPiece(piece);
        startDrag(piece, e);
    });
    
    return piece;
}

function selectPiece(piece) {
    if (selectedPiece) {
        selectedPiece.el.classList.remove('selected');
    }
    selectedPiece = piece;
    if (piece) {
        piece.el.classList.add('selected');
        currentZIndex++;
        piece.el.style.zIndex = currentZIndex;
    }
}

function startDrag(piece, e) {
    isDragging = true;
    piece.el.classList.add('dragging');
    
    // マウス位置と要素の左上座標のオフセットを記憶
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    dragOffset.x = mouseX - piece.x;
    dragOffset.y = mouseY - piece.y;
}

// ドキュメント全体でマウスイベントを監視
document.addEventListener('mousemove', (e) => {
    if (!isDragging || !selectedPiece) return;
    
    const rect = canvas.getBoundingClientRect();
    let newX = e.clientX - rect.left - dragOffset.x;
    let newY = e.clientY - rect.top - dragOffset.y;
    
    // Shiftキーが押されていない場合はグリッドにスナップ（0.25マス単位）
    // 0.25マス（10px）単位にすることで、1.5マス(60px)や2.25マス(90px)が綺麗に揃います
    if (!e.shiftKey) {
        const snapSize = 10;
        newX = Math.round(newX / snapSize) * snapSize;
        newY = Math.round(newY / snapSize) * snapSize;
    }
    
    selectedPiece.x = newX;
    selectedPiece.y = newY;
    selectedPiece.el.style.left = `${newX}px`;
    selectedPiece.el.style.top = `${newY}px`;
});

document.addEventListener('mouseup', () => {
    if (isDragging && selectedPiece) {
        selectedPiece.el.classList.remove('dragging');
        isDragging = false;
    }
});

// キャンバスの背景クリックで選択解除
canvas.addEventListener('mousedown', (e) => {
    if (e.target === canvas) {
        selectPiece(null);
    }
});

// 回転処理
function rotateSelected() {
    if (!selectedPiece) return;
    selectedPiece.rotation = (selectedPiece.rotation + 90) % 360;
    selectedPiece.el.style.transform = `rotate(${selectedPiece.rotation}deg)`;
}

// 削除処理
function deleteSelected() {
    if (!selectedPiece) return;
    selectedPiece.el.remove();
    pieces = pieces.filter(p => p.id !== selectedPiece.id);
    selectedPiece = null;
}

// キーボードショートカット
document.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') {
        rotateSelected();
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
        deleteSelected();
    }
});

// 削除・クリア処理
function clearCanvas(skipConfirm = false) {
    if (skipConfirm || confirm('すべての道路パーツを削除しますか？')) {
        pieces.forEach(p => p.el.remove());
        pieces = [];
        selectedPiece = null;
    }
}

// ボタンイベント
document.getElementById('btn-rotate').addEventListener('click', rotateSelected);
document.getElementById('btn-delete').addEventListener('click', deleteSelected);
document.getElementById('btn-clear').addEventListener('click', () => clearCanvas(false));

// キャンバスのパン
let isPanning = false;
let panStart = { x: 0, y: 0 };
let canvasPos = { x: -1000, y: -1000 }; // css初期値

document.addEventListener('mousedown', (e) => {
    // 中ボタンドラッグ、または背景（キャンバス）の左ボタンドラッグ
    if (e.button === 1 || (e.button === 0 && (e.target === canvas || e.target.classList.contains('canvas-container')))) {
        isPanning = true;
        panStart.x = e.clientX;
        panStart.y = e.clientY;
        canvas.style.cursor = 'grabbing';
        e.preventDefault();
    }
});

document.addEventListener('mousemove', (e) => {
    if (isPanning) {
        const dx = e.clientX - panStart.x;
        const dy = e.clientY - panStart.y;
        panStart.x = e.clientX;
        panStart.y = e.clientY;
        
        canvasPos.x += dx;
        canvasPos.y += dy;
        canvas.style.left = `${canvasPos.x}px`;
        canvas.style.top = `${canvasPos.y}px`;
    }
});

document.addEventListener('mouseup', (e) => {
    if (isPanning) {
        isPanning = false;
        canvas.style.cursor = 'crosshair';
    }
});

// 初期化
initPalette();

// --- 自動生成シミュレーション ---
const SIM_PIECES = {
    'straight': {
        cx: 1, cy: 1,
        segments: [[1,0, 1,1], [1,1, 1,2]],
        connections: [{x:1, y:0, dx:0, dy:-1}, {x:1, y:2, dx:0, dy:1}]
    },
    'curve': {
        cx: 2, cy: 2,
        segments: [[2,0, 2,1], [2,1, 2,2], [2,2, 3,2], [3,2, 4,2]],
        connections: [{x:2, y:0, dx:0, dy:-1}, {x:4, y:2, dx:1, dy:0}]
    },
    't-junction': {
        cx: 2, cy: 2,
        segments: [[2,0, 2,1], [2,1, 2,2], [2,2, 2,3], [2,3, 2,4], [2,2, 3,2], [3,2, 4,2]],
        connections: [{x:2, y:0, dx:0, dy:-1}, {x:2, y:4, dx:0, dy:1}, {x:4, y:2, dx:1, dy:0}]
    }
};

function rotatePoint(x, y, cx, cy, rot) {
    let nx = x, ny = y;
    for(let i=0; i<rot; i++) {
        let tempX = cx - (ny - cy);
        let tempY = cy + (nx - cx);
        nx = tempX; ny = tempY;
    }
    return {x: nx, y: ny};
}

function rotateDir(dx, dy, rot) {
    let ndx = dx, ndy = dy;
    for(let i=0; i<rot; i++) {
        let tempX = -ndy;
        let tempY = ndx;
        ndx = tempX; ndy = tempY;
    }
    return {dx: ndx, dy: ndy};
}

function rotatePiece(pieceDef, rot) {
    if (rot === 0) return pieceDef;
    let cx = pieceDef.cx;
    let cy = pieceDef.cy;
    
    let rotatedSegments = pieceDef.segments.map(seg => {
        let p1 = rotatePoint(seg[0], seg[1], cx, cy, rot);
        let p2 = rotatePoint(seg[2], seg[3], cx, cy, rot);
        return [p1.x, p1.y, p2.x, p2.y];
    });
    
    let rotatedConnections = pieceDef.connections.map(c => {
        let p = rotatePoint(c.x, c.y, cx, cy, rot);
        let dir = rotateDir(c.dx, c.dy, rot);
        return { x: p.x, y: p.y, dx: dir.dx, dy: dir.dy };
    });
    
    return { cx, cy, segments: rotatedSegments, connections: rotatedConnections };
}

function checkPlacement(boxX, boxY, rotPieceDef, grid) {
    let globalSegments = [];
    let globalVertices = new Set();
    let globalConnections = new Map();
    
    rotPieceDef.connections.forEach(c => {
        let gx = boxX + c.x;
        let gy = boxY + c.y;
        globalConnections.set(`${gx},${gy}`, {dx: c.dx, dy: c.dy});
    });
    
    for (let seg of rotPieceDef.segments) {
        let x1 = boxX + seg[0];
        let y1 = boxY + seg[1];
        let x2 = boxX + seg[2];
        let y2 = boxY + seg[3];
        
        let edgeKey = x1 < x2 || (x1 === x2 && y1 < y2) ? `${x1},${y1},${x2},${y2}` : `${x2},${y2},${x1},${y1}`;
        if (grid.edges.has(edgeKey)) return false; 
        globalSegments.push(edgeKey);
        
        globalVertices.add(`${x1},${y1}`);
        globalVertices.add(`${x2},${y2}`);
    }
    
    for (let vKey of globalVertices) {
        if (grid.vertices.has(vKey)) {
            let gridV = grid.vertices.get(vKey);
            if (!gridV.isOpen) return false; 
            
            let pConn = globalConnections.get(vKey);
            if (!pConn) return false; 
            
            if (pConn.dx !== -gridV.dx || pConn.dy !== -gridV.dy) return false;
        }
    }
    
    return { segments: globalSegments, connections: globalConnections, vertices: globalVertices };
}

function applyPlacement(placement, grid, parentIndex, fusedIndices) {
    if (!grid.pieceGraph.has(placement.index)) {
        grid.pieceGraph.set(placement.index, []);
    }
    if (parentIndex !== undefined) {
        grid.pieceGraph.get(placement.index).push(parentIndex);
        grid.pieceGraph.get(parentIndex).push(placement.index);
    }
    if (fusedIndices) {
        for (let fi of fusedIndices) {
            grid.pieceGraph.get(placement.index).push(fi);
            grid.pieceGraph.get(fi).push(placement.index);
        }
    }

    placement.segments.forEach(seg => grid.edges.add(seg));
    
    for (let vKey of placement.vertices) {
        if (grid.vertices.has(vKey)) {
            let v = grid.vertices.get(vKey);
            v.isOpen = false;
            grid.openConnections = grid.openConnections.filter(c => `${c.x},${c.y}` !== vKey);
        } else {
            let pConn = placement.connections.get(vKey);
            if (pConn) {
                grid.vertices.set(vKey, { 
                    isOpen: true, dx: pConn.dx, dy: pConn.dy,
                    branchDist: placement.branchDist || 0,
                    pieceIndex: placement.index
                });
                let parts = vKey.split(',');
                grid.openConnections.push({ 
                    x: parseInt(parts[0]), 
                    y: parseInt(parts[1]), 
                    dx: pConn.dx, 
                    dy: pConn.dy,
                    branchDist: placement.branchDist || 0,
                    pieceIndex: placement.index
                });
            } else {
                grid.vertices.set(vKey, { isOpen: false });
            }
        }
    }
}

function centerCameraOnBoundingBox() {
    if (pieces.length === 0) return;
    
    let minX = Infinity, minY = Infinity;
    let maxX = -Infinity, maxY = -Infinity;
    
    pieces.forEach(p => {
        const rectWidth = ROAD_TYPES[p.type].width;
        const rectHeight = ROAD_TYPES[p.type].height;
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x + rectWidth > maxX) maxX = p.x + rectWidth;
        if (p.y + rectHeight > maxY) maxY = p.y + rectHeight;
    });
    
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    
    const container = document.querySelector('.canvas-container');
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    canvasPos.x = (width / 2) - centerX;
    canvasPos.y = (height / 2) - centerY;
    
    canvas.style.transition = 'left 0.5s ease-out, top 0.5s ease-out';
    canvas.style.left = `${canvasPos.x}px`;
    canvas.style.top = `${canvasPos.y}px`;
    
    setTimeout(() => {
        canvas.style.transition = 'none';
    }, 500);
}

function getShortestPath(vStart, vEnd, adj) {
    let queue = [{v: vStart, dist: 0}];
    let visited = new Set([vStart]);
    let head = 0;
    while(head < queue.length) {
        let {v, dist} = queue[head++];
        if (v === vEnd) return dist;
        let neighbors = adj.get(v) || [];
        for (let n of neighbors) {
            if (!visited.has(n)) {
                visited.add(n);
                queue.push({v: n, dist: dist + 1});
            }
        }
    }
    return Infinity;
}

function generateLayout(initialLimits) {
    let limits = { ...initialLimits };
    let grid = {
        edges: new Set(),
        vertices: new Map(),
        openConnections: [],
        pieceGraph: new Map()
    };
    let sequence = [];
    let forcedDeadEnds = 0;
    
    let availableTypes = Object.keys(limits).filter(k => limits[k] > 0);
    if (availableTypes.length === 0) return { sequence, deadEnds: 0, piecesPlaced: 0, maxBranchDist: 0 };
    
    let startX = 66; // 1980px
    let startY = 66;
    let startType = availableTypes[Math.floor(Math.random() * availableTypes.length)];
    let rot = Math.floor(Math.random() * 4);
    let pieceDef = rotatePiece(SIM_PIECES[startType], rot);
    
    let placement = checkPlacement(startX, startY, pieceDef, grid);
    if (placement) {
        placement.branchDist = startType === 't-junction' ? 0 : 1;
        placement.index = 0;
        applyPlacement(placement, grid);
        sequence.push({ type: startType, x: startX * 30, y: startY * 30, rot: rot * 90 });
        limits[startType]--;
    }
    
    let isRunning = true;
    while(isRunning) {
        if (grid.openConnections.length === 0) break;
        let currentAvailable = Object.keys(limits).filter(k => limits[k] > 0);
        if (currentAvailable.length === 0) break;
        
        let adj = new Map();
        grid.edges.forEach(e => {
            let [x1, y1, x2, y2] = e.split(',').map(Number);
            let p1 = `${x1},${y1}`, p2 = `${x2},${y2}`;
            if (!adj.has(p1)) adj.set(p1, []);
            if (!adj.has(p2)) adj.set(p2, []);
            adj.get(p1).push(p2);
            adj.get(p2).push(p1);
        });
        
        let evaluatedConns = [];
        for (let i = 0; i < grid.openConnections.length; i++) {
            let oConn = grid.openConnections[i];
            let validPlacements = [];
            
            for (let type of currentAvailable) {
                for (let r = 0; r < 4; r++) {
                    let baseDef = SIM_PIECES[type];
                    let rotDef = rotatePiece(baseDef, r);
                    for (let pConn of rotDef.connections) {
                        if (pConn.dx === -oConn.dx && pConn.dy === -oConn.dy) {
                            let boxX = oConn.x - pConn.x;
                            let boxY = oConn.y - pConn.y;
                            let pl = checkPlacement(boxX, boxY, rotDef, grid);
                            if (pl) {
                                pl.branchDist = type === 't-junction' ? 0 : (oConn.branchDist || 0) + 1;
                                validPlacements.push({type, rot: r, boxX, boxY, pl});
                            }
                        }
                    }
                }
            }
            
            if (validPlacements.length === 0) {
                grid.vertices.get(`${oConn.x},${oConn.y}`).isOpen = false;
                grid.openConnections.splice(i, 1);
                i--;
                forcedDeadEnds++;
            } else {
                evaluatedConns.push({oConn, index: i, validPlacements});
            }
        }
        
        if (evaluatedConns.length === 0) break; 
        
        let minValid = Math.min(...evaluatedConns.map(c => c.validPlacements.length));
        let criticalConns = evaluatedConns.filter(c => c.validPlacements.length === minValid);
        let chosenConn = criticalConns[Math.floor(Math.random() * criticalConns.length)];
        
        let bestPlacements = [];
        let maxScore = -Infinity;
        let totalRemaining = Object.values(limits).reduce((a,b)=>a+b, 0);
        
        for (let vp of chosenConn.validPlacements) {
            let score = 0;
            let fusions = 0;
            let newConns = 0;
            let primaryKey = `${chosenConn.oConn.x},${chosenConn.oConn.y}`;
            
            for (let vKey of vp.pl.vertices) {
                if (grid.vertices.has(vKey)) {
                    if (vKey !== primaryKey) {
                        let dist = getShortestPath(primaryKey, vKey, adj);
                        if (dist <= 12) {
                            score -= 5000; // 小さい正方形（4パーツの閉路など）を禁止
                        } else {
                            fusions++;
                            let fusedV = grid.vertices.get(vKey);
                            let combinedDist = (vp.pl.branchDist || 0) + (fusedV.branchDist || 0);
                            if (combinedDist > 3) {
                                score -= Math.pow(combinedDist, 2) * 10;
                            }
                        }
                    }
                } else {
                    let pc = vp.pl.connections.get(vKey);
                    if (pc) {
                        newConns++;
                        let [vx, vy] = vKey.split(',').map(Number);
                        if (grid.vertices.has(`${vx + pc.dx},${vy + pc.dy}`)) {
                            score -= 40; 
                        }
                    }
                }
            }
            
            // 分岐間の距離を極力短くするため減点
            let newChain = vp.pl.branchDist || 0;
            if (newChain > 2) {
                score -= Math.pow(newChain, 2) * 20;
            }
            
            // 他の空き接続先とループ・合流する場合は大加点（行き止まりを減らす）
            score += fusions * 100;
            
            let estimatedOpen = grid.openConnections.length + newConns - 1 - fusions;
            // パーツが余っているのに全て閉じてしまう配置は避ける
            if (estimatedOpen <= 0 && totalRemaining > 1) {
                score -= 2000;
            }
            
            let netChange = newConns - 1; 
            if (totalRemaining <= grid.openConnections.length + netChange) {
                score -= netChange * 50;
            }
            
            if (vp.type === 't-junction') {
                if (totalRemaining > 10) score += 10;
                else score -= 20;
            }
            
            score += Math.random() * 5; 
            
            if (score > maxScore) {
                maxScore = score;
                bestPlacements = [vp];
            } else if (score === maxScore) {
                bestPlacements.push(vp);
            }
        }
        
        let best = bestPlacements[Math.floor(Math.random() * bestPlacements.length)];
        
        let fusedIndices = [];
        let primaryKey = `${chosenConn.oConn.x},${chosenConn.oConn.y}`;
        for (let vKey of best.pl.vertices) {
            if (grid.vertices.has(vKey) && vKey !== primaryKey) {
                let fusedV = grid.vertices.get(vKey);
                if (fusedV.pieceIndex !== undefined) {
                    fusedIndices.push(fusedV.pieceIndex);
                }
            }
        }
        
        best.pl.index = sequence.length;
        applyPlacement(best.pl, grid, chosenConn.oConn.pieceIndex, fusedIndices);
        sequence.push({ type: best.type, x: best.boxX * 30, y: best.boxY * 30, rot: best.rot * 90 });
        limits[best.type]--;
    }
    
    let trueMaxBranchDist = 0;
    let visitedNodes = new Set();
    for (let i = 0; i < sequence.length; i++) {
        if (sequence[i].type === 't-junction') continue;
        if (visitedNodes.has(i)) continue;
        
        let compSize = 0;
        let queue = [i];
        visitedNodes.add(i);
        
        while (queue.length > 0) {
            let curr = queue.shift();
            compSize++;
            
            let neighbors = grid.pieceGraph.get(curr) || [];
            for (let n of neighbors) {
                if (sequence[n].type !== 't-junction' && !visitedNodes.has(n)) {
                    visitedNodes.add(n);
                    queue.push(n);
                }
            }
        }
        
        if (compSize > trueMaxBranchDist) {
            trueMaxBranchDist = compSize;
        }
    }
    
    return {
        sequence,
        deadEnds: grid.openConnections.length + forcedDeadEnds,
        piecesPlaced: sequence.length,
        maxBranchDist: trueMaxBranchDist
    };
}

let bgWorkerTimer = null;
let globalBestResult = null;
let currentBestDeadEnds = Infinity;
let stopDrawing = false;
let globalTotalTrials = 0;
let globalSearchStartTime = 0;

function renderStatus(result, isSearching) {
    if (!result) return "パーツの使用数が0です";
    
    let totalExpected = parseInt(document.getElementById('sim-limit-straight').value || 0) + 
                        parseInt(document.getElementById('sim-limit-curve').value || 0) + 
                        parseInt(document.getElementById('sim-limit-t-junction').value || 0);
                        
    let unused = totalExpected - result.piecesPlaced;
    let deadEnds = result.deadEnds;
    let maxBranch = result.maxBranchDist;
    
    let elapsedMs = globalSearchStartTime ? (Date.now() - globalSearchStartTime) : 0;
    let elapsedSec = (elapsedMs / 1000).toFixed(1);

    let title = "";
    if (unused === 0 && deadEnds === 0) {
        title = `<strong style="color: #10b981; display: block; margin-bottom: 5px;">基本条件クリア！</strong><span style="font-size: 0.8rem; color: #cbd5e1;">(さらに美しさを最適化中...)</span>`;
    } else {
        title = `<strong style="color: #f8fafc; display: block; margin-bottom: 5px;">基本条件を探索中...</strong>`;
    }

    return `
        <div style="text-align: center; margin-bottom: 12px; line-height: 1.4;">${title}</div>
        <div style="background: #1e293b; padding: 12px; border-radius: 6px; font-size: 0.9rem; text-align: left; color: #f8fafc; display: flex; flex-direction: column; gap: 8px; border: 1px solid #334155;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span title="指定されたパーツで使われていない数">未配置パーツ:</span> 
                <strong style="color: ${unused > 0 ? '#ef4444' : '#10b981'}">${unused} 個</strong>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span title="物理的にそれ以上道を伸ばせない箇所">行き止まり:</span> 
                <strong style="color: ${deadEnds > 0 ? '#f59e0b' : '#10b981'}">${deadEnds} 箇所</strong>
            </div>
            <div style="height: 1px; background: #334155; margin: 4px 0;"></div>
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <span title="分岐（T字路）を通らない最大連続パーツ数（低いほど良い）">分岐間最大距離:</span> 
                <strong style="color: #93c5fd;">${maxBranch} パーツ</strong>
            </div>
            <div style="height: 1px; background: #334155; margin: 4px 0;"></div>
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; color: #94a3b8;">
                <span title="これまで試行した総パターン数">試行回数:</span> 
                <strong id="sim-stat-trials">${globalTotalTrials.toLocaleString()} 回</strong>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; color: #94a3b8;">
                <span title="探索を開始してからの経過時間">探索時間:</span> 
                <strong id="sim-stat-time">${elapsedSec} 秒</strong>
            </div>
        </div>
    `;
}

async function drawResult(result) {
    stopDrawing = false;
    clearCanvas(true);
    if (!result || result.sequence.length === 0) return;
    
    let first = result.sequence[0];
    createPiece(first.type, first.x, first.y, first.rot);
    centerCameraOnBoundingBox();
    
    for (let i = 1; i < result.sequence.length; i++) {
        if (stopDrawing) break;
        await new Promise(r => setTimeout(r, 60)); 
        let p = result.sequence[i];
        createPiece(p.type, p.x, p.y, p.rot);
    }
    
    if (!stopDrawing) {
        centerCameraOnBoundingBox();
    }
}

async function runSimulation() {
    // 進行中の処理をキャンセル
    stopDrawing = true;
    if (bgWorkerTimer) clearTimeout(bgWorkerTimer);
    bgWorkerTimer = null;
    
    // 描画停止を少し待つ
    await new Promise(r => setTimeout(r, 100));
    
    let initialLimits = {
        'straight': parseInt(document.getElementById('sim-limit-straight').value) || 0,
        'curve': parseInt(document.getElementById('sim-limit-curve').value) || 0,
        't-junction': parseInt(document.getElementById('sim-limit-t-junction').value) || 0
    };
    let totalExpected = initialLimits.straight + initialLimits.curve + initialLimits['t-junction'];
    
    globalTotalTrials = 0;
    globalSearchStartTime = Date.now();
    
    let statusEl = document.getElementById('sim-status');
    statusEl.innerText = "初期探索中...";
    statusEl.style.color = "#0f172a";
    
    const SIMULATION_COUNT = 100;
    let bestResult = null;
    let bestScore = -Infinity;
    
    for (let i = 0; i < SIMULATION_COUNT; i++) {
        globalTotalTrials++;
        let result = generateLayout(initialLimits);
        let unused = totalExpected - result.piecesPlaced;
        // 優先度: 1.未使用(極大) 2.行き止まり(大) 3.分岐間最大距離の少なさ(中)
        let score = -(unused * 100000) - (result.deadEnds * 1000) - (result.maxBranchDist * 10);
        
        if (score > bestScore) {
            bestScore = score;
            bestResult = result;
        }
    }
    
    globalBestResult = bestResult;
    currentBestDeadEnds = bestResult ? bestResult.deadEnds : 0;
    
    if (!bestResult || bestResult.sequence.length === 0) {
        statusEl.innerText = "パーツの使用数が0です";
        return;
    }
    
    let currentUnused = totalExpected - globalBestResult.piecesPlaced;
    statusEl.innerHTML = `<div style="text-align: center; color: #f59e0b; margin-bottom: 5px; font-weight: bold;">描画中...</div>` + renderStatus(globalBestResult, true);
    
    await drawResult(globalBestResult);
    if (stopDrawing) return;
    
    statusEl.innerHTML = renderStatus(globalBestResult, true);
    startBackgroundSearch(initialLimits);
}

function startBackgroundSearch(initialLimits) {
    let totalExpected = initialLimits.straight + initialLimits.curve + initialLimits['t-junction'];
    let searchStep = async () => {
        if (stopDrawing || !globalBestResult) return;
        
        let localBest = null;
        let localBestScore = -Infinity;
        
        // 1フレームで20回試行（メインスレッドをブロックしすぎない程度）
        for (let i = 0; i < 20; i++) {
            globalTotalTrials++;
            let result = generateLayout(initialLimits);
            let unused = totalExpected - result.piecesPlaced;
            let score = -(unused * 100000) - (result.deadEnds * 1000) - (result.maxBranchDist * 10);
            if (score > localBestScore) {
                localBestScore = score;
                localBest = result;
            }
        }
        
        let currentUnused = totalExpected - globalBestResult.piecesPlaced;
        let currentScore = -(currentUnused * 100000) - (globalBestResult.deadEnds * 1000) - (globalBestResult.maxBranchDist * 10);
        
        if (localBestScore > currentScore) {
            globalBestResult = localBest;
            currentBestDeadEnds = localBest.deadEnds;
            
            let statusEl = document.getElementById('sim-status');
            statusEl.innerHTML = `<div style="text-align: center; color: #f59e0b; margin-bottom: 5px; font-weight: bold;">改善案を発見！描画中...</div>` + renderStatus(globalBestResult, true);
            
            await drawResult(globalBestResult);
            if (stopDrawing) return;
            
            statusEl.innerHTML = renderStatus(globalBestResult, true);
            bgWorkerTimer = setTimeout(searchStep, 50);
            return;
        } else {
            let trialsEl = document.getElementById('sim-stat-trials');
            let timeEl = document.getElementById('sim-stat-time');
            if (trialsEl && timeEl) {
                trialsEl.innerText = `${globalTotalTrials.toLocaleString()} 回`;
                let elapsedSec = ((Date.now() - globalSearchStartTime) / 1000).toFixed(1);
                timeEl.innerText = `${elapsedSec} 秒`;
            }
        }
        
        // 50msごとに探索を継続
        bgWorkerTimer = setTimeout(searchStep, 50);
    };
    
    bgWorkerTimer = setTimeout(searchStep, 50);
}

document.getElementById('btn-simulate').addEventListener('click', async () => {
    const btn = document.getElementById('btn-simulate');
    btn.disabled = true;
    btn.textContent = '自動生成中...';
    
    await runSimulation();
    
    btn.disabled = false;
    btn.textContent = '▶ シミュレーション開始';
});
