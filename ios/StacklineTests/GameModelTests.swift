import XCTest
@testable import Stackline

final class GameModelTests: XCTestCase {

    func testEveryRotationStaysInFourByFourBox() {
        for kind in PieceKind.allCases {
            for r in 0..<4 {
                let cells = Shapes.cells(kind: kind, rotation: r)
                XCTAssertEqual(cells.count, 4, "\(kind) rotation \(r)")
                XCTAssertTrue(cells.allSatisfy { (0...3).contains($0.x) && (0...3).contains($0.y) })
            }
        }
    }

    func testFourRotationsReturnToStart() {
        for kind in PieceKind.allCases {
            XCTAssertEqual(Set(Shapes.cells(kind: kind, rotation: 4)),
                           Set(Shapes.cells(kind: kind, rotation: 0)), "\(kind)")
        }
    }

    func testPieceOutsideWallDoesNotFit() {
        let board = Board()
        // Horizontal I piece starting at column -1 pokes out the left wall.
        XCTAssertFalse(board.fits(Piece(kind: .i, rotation: 0, x: -1, y: 5)))
        XCTAssertTrue(board.fits(Piece(kind: .i, rotation: 0, x: 0, y: 5)))
    }

    func testClearingFullRowShiftsRowsDown() {
        var rows = Array(repeating: Array(repeating: PieceKind?.none, count: Board.width),
                         count: Board.height)
        rows[Board.height - 1] = Array(repeating: .o, count: Board.width)  // full bottom row
        rows[Board.height - 2][0] = .t                                     // partial row above
        var board = Board(cells: rows)

        XCTAssertEqual(board.clearLines(), 1)
        // The partial row above has dropped into the bottom slot.
        XCTAssertEqual(board.cells[Board.height - 1][0], .t)
        XCTAssertEqual(board.cells[Board.height - 1].compactMap { $0 }.count, 1)
        // A new empty row was added at the top.
        XCTAssertTrue(board.cells[0].allSatisfy { $0 == nil })
    }

    func testHardDropAddsScoreAndLocks() {
        let game = StacklineGame()
        let before = game.score
        game.hardDrop()
        XCTAssertGreaterThan(game.score, before)
        XCTAssertNotNil(game.active)
    }
}
