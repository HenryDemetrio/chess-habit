"""Run with python scripts/engine.py /path/to/stockfish (pip install chess)."""
import json
import sys
import chess
import chess.engine
from pathlib import Path

def read(name):
    return json.loads(Path('src', name + '.json').read_text(encoding='utf8'))

def evaluate(board, move=None):
    roots = [board.parse_uci(move)] if move else None
    info = sf.analyse(board, chess.engine.Limit(depth=15), game=object(), root_moves=roots)
    return info['pv'][0].uci(), info['score'].relative.score(mate_score=30000)

with chess.engine.SimpleEngine.popen_uci(sys.argv[1]) as sf:
    print(sf.id)
    total = alternatives = 0
    for puzzle in read('puzzles'):
        board = chess.Board(puzzle['fen'])
        moves = puzzle['moves']
        for idx, move in enumerate(moves):
            if idx % 2:
                best, score = evaluate(board)
                assert best == move, (puzzle['id'], best, move)
                total += 1
                for alt in puzzle['steps'][idx // 2]['alts']:
                    _, value = evaluate(board, alt['pv'][0])
                    assert value < score - 100, (puzzle['id'], alt, value)
                    alternatives += 1
            board.push_uci(move)
    print(total, 'decisions,', alternatives, 'alternatives')
    for opening in read('openings'):
        board = chess.Board()
        for move, _ in opening['line']:
            _, value = evaluate(board, move)
            print(opening['name'], move, value)
            assert abs(value) < 150
            board.push_uci(move)
