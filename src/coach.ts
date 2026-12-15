import { Chess, type Square } from 'chess.js'
import { describe, position } from './Board'
import type { Line } from './engine'
export function explain(fen: string, line?: Line) {
  if (!line) return 'Não tenho certeza. Não há uma linha do motor para esta posição.'
  const { history } = position(line.pv.slice(0, 3), fen)
  const [first, answer, next] = history
  const reason = first.san.endsWith('#')
    ? 'O rei não tem defesa legal.'
    : first.san.endsWith('+')
      ? 'O rival precisa sair do xeque antes de executar outro plano.'
      : first.captured
        ? 'Confira se o rival consegue recuperar o material na resposta.'
        : first.isKingsideCastle() || first.isQueensideCastle()
          ? 'O rei sai do centro e a torre entra no jogo.'
          : 'Compare a resposta do rival com a sua próxima jogada.'
  return (
    describe(first) +
    '. ' +
    reason +
    (answer
      ? ' Uma continuação possível é ' +
        describe(answer).toLowerCase() +
        (next ? ', depois ' + describe(next).toLowerCase() : '') +
        '.'
      : '')
  )
}
export function pawnRule(fen: string, q: string) {
  const dest = q
    .toLowerCase()
    .match(/\b[a-h][1-8]\b/g)
    ?.at(-1) as Square | undefined
  if (!dest || !/(pe[aã]o|pe[oõ]es|comer|come |captur)/i.test(q)) return
  const b = new Chess(fen)
  const pawn = b
    .moves({ verbose: true })
    .find((m) => m.to === dest && m.piece === 'p' && m.captured)
  if (pawn)
    return (
      describe(pawn) +
      '. O peão captura uma casa na diagonal para a frente. ' +
      (pawn.isEnPassant()
        ? 'Aqui vale a captura de passagem porque o peão rival acabou de avançar duas casas.'
        : 'Há uma peça adversária nesse destino e o seu rei continua seguro.')
    )
  return (
    'Nesta posição, o lado da vez não tem captura legal de peão em ' +
    dest +
    '. Confira a diagonal para a frente, a presença de uma peça adversária e se o rei ficaria em xeque.'
  )
}
export function observation(fen: string) {
  const b = new Chess(fen)
  if (b.isCheckmate()) return 'É mate. O rei está em xeque e não há defesa legal.'
  if (b.inCheck())
    return 'O rei está em xeque. Primeiro procure uma fuga, uma captura de quem ataca ou um bloqueio.'
  const enemy = b.turn() === 'w' ? 'b' : 'w'
  const attacked = b
    .board()
    .flat()
    .filter((p) => p && p.color === b.turn() && b.isAttacked(p.square, enemy))
    .map((p) => p!.square)
  return attacked.length
    ? 'O adversário ataca peças suas em ' +
        attacked.join(', ') +
        '. Um ataque não garante uma captura segura. Confira quem defende cada casa.'
    : 'Nenhuma peça sua está sob ataque direto. Não tenho certeza sobre ameaças mais distantes sem uma linha do motor.'
}
