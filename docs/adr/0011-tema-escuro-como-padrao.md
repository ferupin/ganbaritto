# 0011. Tema escuro como padrão

**Status:** Aceito, versão 0.7.0. Substitui a parte "claro por padrão" da [ADR 0003](0003-tema-claro-e-escuro-sem-automatico.md).

## Contexto
A mesa escura com a folha creme virou a identidade visual do app (ADR 0010). Quem abre o app pela primeira vez deve ver essa identidade, e não a versão clara.

## Decisão
`next-themes` com `defaultTheme="dark"`. Continuam valendo: só dois temas, `enableSystem={false}` (o app ignora o tema do aparelho) e a escolha guardada em `examgen.v1.theme`.

Quem nunca abriu o app começa no escuro. Quem já escolheu um tema (claro ou escuro) mantém a escolha, porque ela está no navegador. A cor da barra do navegador no celular (`theme-color`) já começa escura e o interruptor a acerta ao mudar de tema.

## Consequências
Primeira impressão alinhada à identidade. A impressão continua sempre em papel claro. Os testes de navegador que precisam do tema claro o escolhem explicitamente (`setTheme`).

## Alternativas consideradas
Seguir o tema do aparelho: descartado na ADR 0003 (a tela mudaria sozinha).
