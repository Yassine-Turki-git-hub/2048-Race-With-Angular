//cells[x][y] is one square. x goes to the right, y goes down.
// And null means the suqre is empty.
export const BOARD_SIZE = 4;

export type Direction = 'up' | 'right' | 'down' | 'left';
export type RandomFn = () => number;

export interface Position {
    x: number;
    y: number;
};

export interface Tile {
    x: number;
    y: number;
    value:number;
    previousPosition:Position|null;
    mergedFrom: Tile[] | null;
};

export interface Board {
    size:number;
    cells: (Tile|null)[][];
};

export interface PlayResult{
    board: Board;
    scoreGained:number;
    moved:boolean;
    reachedGoal:boolean;
    stuck:boolean;
};

//these are the vectors of movements when the tiles slide
const VECTORS: Record<Direction, Position>={
    up: {x:0, y:-1},
    right: {x:1, y:0},
    down: {x:0, y:1},
    left: {x:-1, y:0}
};

//"createRng" gives both boards the same random sequence later. Pass one function into both players, and call it once for the opening tile.
export function createRng(seed: number): RandomFn {
    let state = seed >>> 0;
    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    };
};

//this function returns and empty board
export function emptyBoard(size = BOARD_SIZE): Board {
    const cells: (Tile|null)[][] =[];
    for (let x = 0; x<size; x++){
        cells[x] = [];
        for (let y = 0; y<size; y++){
            cells[x][y] =null;
        }
    }
    return {size, cells};
};

//this function copies a board (without the previous position and merged from fields)
export function copyBoard(board: Board): Board{
    const cells:(Tile|null)[][]= [];
    for (let x=0; x <board.size; x++){
        cells[x]=[];
        for (let y=0; y<board.size; y++){
            const tile= board.cells[x][y];
            cells[x][y] =  tile ? {...tile, previousPosition: null, mergedFrom: null} : null;
        }
    }
    return {size: board.size, cells};
};

//this function returns a list of positions of empty cells in a baord
export function availableCells(board: Board):Position[]{
    const emptyCells: Position[] =   [];
    for (let x=0; x<board.size; x++){
        for (let y=0; y<board.size; y++){
            if (!board.cells[x][y]) emptyCells.push({x, y});
        }
    }
    return emptyCells;
};

//this function adds randomly a new tile (if possible)
export function addRandomTile(board: Board, random: RandomFn): Board {
    const open = availableCells(board);
    if (open.length === 0) return board;

    const spot = open[Math.floor(random() * open.length)];
    //90% -> tile "2" vs 10% -> tile "4"
    const value = random() < 0.9 ? 2 : 4;
    const next = copyBoard(board);
    next.cells[spot.x][spot.y] = {
        x: spot.x,
        y: spot.y,
        value,
        previousPosition: null,
        mergedFrom: null
    };
    return next;
};


//this function creates a starting board with a single random tile
export function createStartingBoard(random: RandomFn): Board{
    return addRandomTile(emptyBoard(), random);
};

//this function returns the hghest value inn the tiles
export function maxTileValue(board: Board): number {
    let highest = 0;
    for (const column of board.cells) {
        for (const tile of column) {
            if (tile && tile.value > highest) highest  = tile.value;
        }
    }
    return highest;
};

//this function checkes whether there is some possible moves to do or not in th game
export function hasMoves(board: Board): boolean{
    if (availableCells(board).length >0) return true;
    for (let x = 0; x<board.size; x++){
        for (let y=0; y<board.size; y++){
            const tile = board.cells[x][y];
            if (!tile) continue;
            for (const vector of Object.values(VECTORS)){
                const other  = board.cells[x + vector.x]?.[y + vector.y];
                if (other && other.value === tile.value) return true;
            }
        }
    }
    return false;
};

//"playMove" slides first. If nothing changed, it stops. If something moved, it adds one tile and reports whether the board can still move.
export function playMove(
    board: Board,
    direction: Direction,
    goal: number,
    random:RandomFn
): PlayResult{
    const slide = slideBoard(board, direction, goal);
    if (!slide.moved){
        return {...slide, stuck: !hasMoves(slide.board)};
    }

    const spawned = addRandomTile(slide.board, random);
    return {
        board: spawned,
        scoreGained: slide.scoreGained,
        moved: true,
        reachedGoal: slide.reachedGoal,
        stuck: !hasMoves(spawned)
    };
};

//"slideBoard" visits the far side of the move first. A tile merges once per move because the new tile has "mergedFrom" set. The score goes up by the new value. A goal such as 1024 or 2048 counts as soon as a merge creates a tile at least that large.
function slideBoard(board: Board, direction: Direction, goal:number): PlayResult{
    const next = copyBoard(board);
    //updating the previous position for each tile
    for (const column of next.cells){
        for (const tile of column){
            if (tile) tile.previousPosition = {x:tile.x, y:tile.y};
        }
    }

    const vector = VECTORS[direction];
    const xs = indexes(next.size);
    const ys = indexes(next.size);
    if (vector.x === 1) xs.reverse();
    if (vector.y === 1) ys.reverse();

    let scoreGained = 0;
    let moved = false;
    let reachedGoal = false;

    for (const x of xs){
        for (const y of ys){
            const tile = next.cells[x][y];
            if (!tile) continue;//we don't move empty tiles

            //farthest: the farthest empty cell that can be accessed by the tile after the sliding movement (position not tile)
            //ahead: the position that comes immediatly after "farthest"
            const {farthest, next: ahead} = farthestPosition(next, tile, vector);
            const neighbor = cellAt(next, ahead);//the tile of position "ahead"
            
            if (neighbor && neighbor.value ===  tile.value && !neighbor.mergedFrom){//if the neighbor tile equals the tile and the neighbor is not the result of a merge in this movement (we can merge tiles)
                const merged: Tile = {
                    x: ahead.x,
                    y: ahead.y,
                    value: tile.value * 2,
                    previousPosition: {x: tile.x, y:tile.y},
                    mergedFrom: [tile, neighbor]
                };
                next.cells[tile.x][tile.y] = null;//after the merge we remove the source tile
                next.cells[merged.x][merged.y] = merged;//save the merged tile in the board
                scoreGained += merged.value;//add the value of the merged tile to the gained score
                if (merged.value >= goal) reachedGoal=true;//here we reached the goal if the condition is met
                moved=true;
            } else if (farthest.x !== tile.x || farthest.y !== tile.y){//if we can slide the tile without merging it(we can move the tile)
                next.cells[tile.x][tile.y] =  null;//remove the tile from its old position in the board
                tile.x = farthest.x;
                tile.y = farthest.y;
                next.cells[tile.x][tile.y] =  tile;//save the tile in its new position in the board
                moved = true;
            }
        }
    }
    return {board: next, scoreGained, moved, reachedGoal, stuck: false};//returning the PlayResult
};

//this function returns the position of the farthest empty cell and the cell next to it
function farthestPosition(board: Board, start: Position, vector: Position){
    let previous = {x: start.x, y:start.y};
    let cell =  { x: previous.x + vector.x, y: previous.y + vector.y };

    while (withinBounds(board, cell) && !cellAt(board, cell)){
        previous =cell;
        cell = { x: previous.x + vector.x, y: previous.y + vector.y };
    }

    return {farthest:previous, next:cell};
};

//this function returns the tile at the given postion (and null if there is no tile or out of bounds)
function cellAt(board: Board, position: Position): Tile|null{
    if (!withinBounds(board, position)) return null;
    return board.cells[position.x][position.y];
};

//this function tests if a position is inside the board
function withinBounds(board: Board, position: Position): boolean{
    return position.x >= 0 && position.x < board.size && position.y >= 0 && position.y < board.size;
};

//this function returns an array of the indexes of the cells
function indexes(size: number): number[]{
    return Array.from({length:size}, (_, index) => index);
};