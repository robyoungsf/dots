import Foundation
import Combine

// MARK: - Pieces

enum PieceKind: Int, CaseIterable {
    case i, o, t, s, z, j, l
}

struct Cell: Hashable {
    let x: Int
    let y: Int
}

enum Shapes {
    /// Rotation 0 layouts inside a 4x4 box. x = column, y = row (0 is the top row).
    static let base: [PieceKind: [Cell]] = [
        .i: [Cell(x: 0, y: 1), Cell(x: 1, y: 1), Cell(x: 2, y: 1), Cell(x: 3, y: 1)],
        .o: [Cell(x: 1, y: 1), Cell(x: 2, y: 1), Cell(x: 1, y: 2), Cell(x: 2, y: 2)],
        .t: [Cell(x: 1, y: 0), Cell(x: 0, y: 1), Cell(x: 1, y: 1), Cell(x: 2, y: 1)],
        .s: [Cell(x: 1, y: 0), Cell(x: 2, y: 0), Cell(x: 0, y: 1), Cell(x: 1, y: 1)],
        .z: [Cell(x: 0, y: 0), Cell(x: 1, y: 0), Cell(x: 1, y: 1), Cell(x: 2, y: 1)],
        .j: [Cell(x: 0, y: 0), Cell(x: 0, y: 1), Cell(x: 1, y: 1), Cell(x: 2, y: 1)],
        .l: [Cell(x: 2, y: 0), Cell(x: 0, y: 1), Cell(x: 1, y: 1), Cell(x: 2, y: 1)],
    ]

    static func cells(kind: PieceKind, rotation: Int) -> [Cell] {
        var cells = base[kind]!
        let turns = ((rotation % 4) + 4) % 4
        for _ in 0..<turns {
            // Clockwise quarter turn inside the 4x4 box.
            cells = cells.map { Cell(x: 3 - $0.y, y: $0.x) }
        }
        return cells
    }
}

struct Piece: Equatable {
    var kind: PieceKind
    var rotation: Int = 0
    /// Column of the 4x4 box's left edge.
    var x: Int
    /// Row of the 4x4 box's top edge. Can be negative while spawning.
    var y: Int

    var cells: [Cell] {
        Shapes.cells(kind: kind, rotation: rotation).map { Cell(x: x + $0.x, y: y + $0.y) }
    }

    func moved(dx: Int, dy: Int) -> Piece {
        var p = self
        p.x += dx
        p.y += dy
        return p
    }

    func rotated(by delta: Int) -> Piece {
        var p = self
        p.rotation = ((rotation + delta) % 4 + 4) % 4
        return p
    }
}

// MARK: - Board

struct Board {
    static let width = 10
    static let height = 20

    private(set) var cells: [[PieceKind?]]

    init() {
        cells = Array(repeating: Array(repeating: nil, count: Board.width), count: Board.height)
    }

    init(cells: [[PieceKind?]]) {
        self.cells = cells
    }

    /// True if every cell of the piece is inside the walls, above the floor,
    /// and not overlapping a locked block. Cells above the top edge (y < 0) are allowed.
    func fits(_ piece: Piece) -> Bool {
        piece.cells.allSatisfy { c in
            c.x >= 0 && c.x < Board.width && c.y < Board.height &&
                (c.y < 0 || cells[c.y][c.x] == nil)
        }
    }

    mutating func lock(_ piece: Piece) {
        for c in piece.cells where c.y >= 0 {
            cells[c.y][c.x] = piece.kind
        }
    }

    /// Removes full rows, shifts the rest down, and returns how many rows were cleared.
    mutating func clearLines() -> Int {
        let before = cells.count
        cells.removeAll { row in row.allSatisfy { $0 != nil } }
        let cleared = before - cells.count
        for _ in 0..<cleared {
            cells.insert(Array(repeating: nil, count: Board.width), at: 0)
        }
        return cleared
    }
}

// MARK: - Game

final class StacklineGame: ObservableObject {
    @Published private(set) var board = Board()
    @Published private(set) var active: Piece?
    @Published private(set) var upcoming: [PieceKind] = []
    @Published private(set) var held: PieceKind?
    @Published private(set) var score = 0
    @Published private(set) var lines = 0
    @Published private(set) var isOver = false
    @Published var isPaused = false

    private var bag: [PieceKind] = []
    private var canHold = true

    var level: Int { lines / 10 + 1 }

    /// Seconds between gravity steps. Speeds up each level, with a floor.
    var tickInterval: TimeInterval { max(0.06, 0.8 - Double(level - 1) * 0.07) }

    init() {
        restart()
    }

    func restart() {
        board = Board()
        bag = []
        held = nil
        score = 0
        lines = 0
        isOver = false
        isPaused = false
        canHold = true
        upcoming = (0..<3).map { _ in drawFromBag() }
        spawnNext()
    }

    /// Where the active piece would land if dropped straight down.
    var ghost: Piece? {
        guard var p = active else { return nil }
        while board.fits(p.moved(dx: 0, dy: 1)) {
            p = p.moved(dx: 0, dy: 1)
        }
        return p
    }

    // MARK: Player actions

    func move(_ dx: Int) {
        guard canControl, let p = active else { return }
        let moved = p.moved(dx: dx, dy: 0)
        if board.fits(moved) { active = moved }
    }

    func rotate(clockwise: Bool) {
        guard canControl, let p = active else { return }
        let rotated = p.rotated(by: clockwise ? 1 : -1)
        // Try small sideways nudges so pieces can rotate against a wall.
        for kick in [0, -1, 1, -2, 2] {
            let candidate = rotated.moved(dx: kick, dy: 0)
            if board.fits(candidate) {
                active = candidate
                return
            }
        }
    }

    /// Moves down one row (+1 point). If it cannot move, the piece locks.
    /// Returns true only if the piece actually moved.
    @discardableResult
    func softDrop() -> Bool {
        guard canControl, let p = active else { return false }
        let moved = p.moved(dx: 0, dy: 1)
        if board.fits(moved) {
            active = moved
            score += 1
            return true
        }
        lockActive()
        return false
    }

    func hardDrop() {
        guard canControl, var p = active else { return }
        var distance = 0
        while board.fits(p.moved(dx: 0, dy: 1)) {
            p = p.moved(dx: 0, dy: 1)
            distance += 1
        }
        score += distance * 2
        active = p
        lockActive()
    }

    func hold() {
        guard canControl, canHold, let p = active else { return }
        canHold = false
        active = nil
        if let previous = held {
            held = p.kind
            spawn(previous)
        } else {
            held = p.kind
            spawnNext()
        }
    }

    // MARK: Timing

    /// Called on every gravity step by the view.
    func tick() {
        guard canControl, let p = active else { return }
        let moved = p.moved(dx: 0, dy: 1)
        if board.fits(moved) {
            active = moved
        } else {
            lockActive()
        }
    }

    // MARK: Internals

    private var canControl: Bool { !isPaused && !isOver }

    private func drawFromBag() -> PieceKind {
        if bag.isEmpty {
            bag = PieceKind.allCases.shuffled()
        }
        return bag.removeFirst()
    }

    private func spawnNext() {
        let kind = upcoming.removeFirst()
        upcoming.append(drawFromBag())
        spawn(kind)
    }

    private func spawn(_ kind: PieceKind) {
        let piece = Piece(kind: kind, rotation: 0, x: 3, y: -1)
        if board.fits(piece) {
            active = piece
        } else {
            active = nil
            isOver = true
        }
    }

    private func lockActive() {
        guard let p = active else { return }
        board.lock(p)
        active = nil

        let cleared = board.clearLines()
        if cleared > 0 {
            let multiplier = level
            score += [0, 100, 300, 500, 800][cleared] * multiplier
            lines += cleared
        }

        canHold = true
        if !isOver {
            spawnNext()
        }
    }
}
