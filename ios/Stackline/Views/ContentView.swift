import SwiftUI

// MARK: - Palette (original colors for Stackline)

extension PieceKind {
    var color: Color {
        switch self {
        case .i: return Color(red: 0.31, green: 0.85, blue: 0.93)
        case .o: return Color(red: 0.98, green: 0.82, blue: 0.26)
        case .t: return Color(red: 0.72, green: 0.44, blue: 0.94)
        case .s: return Color(red: 0.42, green: 0.85, blue: 0.47)
        case .z: return Color(red: 0.97, green: 0.42, blue: 0.42)
        case .j: return Color(red: 0.37, green: 0.52, blue: 0.98)
        case .l: return Color(red: 0.98, green: 0.60, blue: 0.27)
        }
    }
}

func drawBlock(_ ctx: inout GraphicsContext, _ rect: CGRect, _ color: Color, alpha: Double = 1) {
    let outer = rect.insetBy(dx: 1, dy: 1)
    let radius = rect.width * 0.18
    ctx.fill(Path(roundedRect: outer, cornerRadius: radius), with: .color(color.opacity(alpha)))
    let highlight = outer.insetBy(dx: 3, dy: 3)
    ctx.stroke(Path(roundedRect: highlight, cornerRadius: radius * 0.6),
               with: .color(.white.opacity(0.25 * alpha)), lineWidth: 1)
}

// MARK: - Board

struct BoardView: View {
    @ObservedObject var game: StacklineGame
    let cell: CGFloat

    var body: some View {
        Canvas { ctx, size in
            ctx.fill(Path(CGRect(origin: .zero, size: size)), with: .color(Color(white: 0.06)))

            // Faint grid for orientation.
            for col in 0...Board.width {
                let x = CGFloat(col) * cell
                var line = Path()
                line.move(to: CGPoint(x: x, y: 0))
                line.addLine(to: CGPoint(x: x, y: size.height))
                ctx.stroke(line, with: .color(.white.opacity(0.04)), lineWidth: 1)
            }

            func rect(_ c: Cell) -> CGRect {
                CGRect(x: CGFloat(c.x) * cell, y: CGFloat(c.y) * cell, width: cell, height: cell)
            }

            // Locked blocks.
            for (y, row) in game.board.cells.enumerated() {
                for (x, kind) in row.enumerated() {
                    if let kind = kind {
                        drawBlock(&ctx, rect(Cell(x: x, y: y)), kind.color)
                    }
                }
            }

            // Ghost, then the active piece on top.
            if let ghost = game.ghost {
                for c in ghost.cells where c.y >= 0 {
                    drawBlock(&ctx, rect(c), ghost.kind.color, alpha: 0.22)
                }
            }
            if let active = game.active {
                for c in active.cells where c.y >= 0 {
                    drawBlock(&ctx, rect(c), active.kind.color)
                }
            }
        }
        .frame(width: cell * CGFloat(Board.width), height: cell * CGFloat(Board.height))
        .overlay {
            if game.isOver {
                Text("GAME OVER")
                    .font(.title2.bold())
                    .padding()
                    .background(.black.opacity(0.8), in: RoundedRectangle(cornerRadius: 10))
            } else if game.isPaused {
                Text("PAUSED")
                    .font(.title2.bold())
                    .padding()
                    .background(.black.opacity(0.8), in: RoundedRectangle(cornerRadius: 10))
            }
        }
    }
}

// MARK: - Previews

struct PiecePreview: View {
    let kind: PieceKind
    var cell: CGFloat = 10

    var body: some View {
        Canvas { ctx, _ in
            for c in Shapes.cells(kind: kind, rotation: 0) {
                let rect = CGRect(x: CGFloat(c.x) * cell, y: CGFloat(c.y) * cell, width: cell, height: cell)
                drawBlock(&ctx, rect, kind.color)
            }
        }
        .frame(width: cell * 4, height: cell * 4)
    }
}

struct Panel<Content: View>: View {
    let title: String
    @ViewBuilder let content: Content

    var body: some View {
        VStack(spacing: 6) {
            Text(title)
                .font(.caption.bold())
                .foregroundStyle(.white.opacity(0.6))
            content
                .frame(width: 60, height: 60)
        }
    }
}

// MARK: - Root screen

struct ContentView: View {
    @StateObject private var game = StacklineGame()
    @Environment(\.scenePhase) private var scenePhase

    /// Drives gravity at 60 Hz; the game decides when a row actually drops.
    private let frame = Timer.publish(every: 1.0 / 60.0, on: .main, in: .common).autoconnect()
    @State private var accumulator: TimeInterval = 0

    /// Tracks how far the current drag has already been applied.
    @State private var dragApplied = CGSize.zero

    var body: some View {
        GeometryReader { geo in
            let cell = min((geo.size.width - 32) / CGFloat(Board.width),
                           (geo.size.height * 0.62) / CGFloat(Board.height))

            VStack(spacing: 16) {
                header

                BoardView(game: game, cell: cell)
                    .gesture(controlGesture(cell: cell))

                controls
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .padding(.vertical)
        }
        .padding(.horizontal)
        .background(Color(red: 0.07, green: 0.07, blue: 0.12).ignoresSafeArea())
        .foregroundStyle(.white)
        .onReceive(frame) { _ in
            guard !game.isPaused, !game.isOver else {
                accumulator = 0
                return
            }
            accumulator += 1.0 / 60.0
            while accumulator >= game.tickInterval {
                accumulator -= game.tickInterval
                game.tick()
            }
        }
        .onChange(of: scenePhase) { _, phase in
            if phase != .active && !game.isOver {
                game.isPaused = true
            }
        }
    }

    private var header: some View {
        HStack(alignment: .top) {
            Panel(title: "HOLD") {
                if let held = game.held {
                    PiecePreview(kind: held)
                }
            }

            Spacer()

            VStack(spacing: 4) {
                stat("SCORE", game.score)
                stat("LINES", game.lines)
                stat("LEVEL", game.level)
            }

            Spacer()

            Panel(title: "NEXT") {
                VStack(spacing: 0) {
                    ForEach(Array(game.upcoming.prefix(2).enumerated()), id: \.offset) { _, kind in
                        PiecePreview(kind: kind, cell: 7)
                            .frame(height: 28)
                    }
                }
            }
        }
    }

    private func stat(_ label: String, _ value: Int) -> some View {
        VStack(spacing: 0) {
            Text(label)
                .font(.caption2.bold())
                .foregroundStyle(.white.opacity(0.6))
            Text("\(value)")
                .font(.title3.monospacedDigit().bold())
        }
    }

    private var controls: some View {
        HStack(spacing: 12) {
            controlButton("Hold") { game.hold() }
            controlButton("Drop") { game.hardDrop() }
            controlButton(game.isPaused ? "Resume" : "Pause") { game.isPaused.toggle() }
            controlButton("Restart") { game.restart() }
        }
    }

    private func controlButton(_ title: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(.subheadline.bold())
                .frame(maxWidth: .infinity, minHeight: 44)
                .background(.white.opacity(0.12), in: RoundedRectangle(cornerRadius: 10))
        }
        .buttonStyle(.plain)
    }

    /// Drag sideways to move, drag down to soft-drop, tap to rotate.
    private func controlGesture(cell: CGFloat) -> some Gesture {
        DragGesture(minimumDistance: 0)
            .onChanged { value in
                let dx = value.translation.width - dragApplied.width
                let stepsX = Int(dx / cell)
                if stepsX != 0 {
                    for _ in 0..<abs(stepsX) {
                        game.move(stepsX > 0 ? 1 : -1)
                    }
                    dragApplied.width += CGFloat(stepsX) * cell
                }

                let dy = value.translation.height - dragApplied.height
                let stepsY = Int(dy / cell)
                if stepsY > 0 {
                    for _ in 0..<stepsY {
                        if !game.softDrop() { break }
                    }
                    dragApplied.height += CGFloat(stepsY) * cell
                }
            }
            .onEnded { value in
                let isTap = abs(value.translation.width) < 10 && abs(value.translation.height) < 10
                if isTap {
                    game.rotate(clockwise: true)
                }
                dragApplied = .zero
            }
    }
}

#Preview {
    ContentView()
}
