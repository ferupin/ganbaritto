# Plano de fases (documento de trabalho)

Este é o documento que usamos para **lembrar e agir**: cada fase tem entrega, critério de pronto, testes e o que precisa da sua decisão. O `ROADMAP.md` continua sendo a visão geral (custo, necessidade, importância); aqui está a **ordem de execução**.

## Como trabalhamos
- Uma fase = uma versão. Mudança nova entra **na próxima versão ainda não publicada** (a última publicada é a que você marcou com "comitado e aprovado").
- Antes de entregar: `npx tsc --noEmit`, `npm run typecheck:e2e`, `npx vitest run`, `npm run build`, `npm run e2e`.
- Mudança estrutural (formato do JSON, armazenamento, nova dependência) pede sua aprovação antes.
- Nada entra se exigir servidor, conta ou envio de dados do aluno.
- Marque `[x]` quando uma etapa for entregue e registre o ponto de retomada no fim do arquivo.

## Estado
- Publicada no repositório: **0.6.2**
- Em andamento: **0.7.0** (Fase D: editar questões; tema escuro padrão)

---

## Fase A, 0.5.8 e 0.5.9: Polimento e confiança
**Objetivo:** pequenas melhorias que tiram atrito e aumentam a confiança nos testes.

- [x] Guarda de build nos testes E2E: se `out/` está mais velho que o código, o teste para com uma mensagem clara (aconteceu no seu 1º `npm run e2e` da 0.5.7: 7 falhas por build velho).
- [x] "Dados e backup" no menu só ganha o destaque âmbar quando há motivo (backup atrasado/nunca feito ou espaço acima de 80%); sem motivo, fica no estilo normal do menu.
- [x] Estabilizar o teste do botão de topo (agora com movimento reduzido).
- [x] Remover do e2e a checagem condicional do modal.
- [x] Dependabot ignora versões maiores de `typescript` e `@types/node` e agrupa as actions.

**Pronto quando:** `npm run e2e` verde no seu Windows depois de `npm run build`.
**Decisão sua:** nenhuma.

## Fase B, 0.6.0: Ciclo de aprender
**Objetivo:** fechar o ciclo "errei, revisei, tentei de novo".

- [x] **Refazer só as que errei:** botão no resultado abre uma tentativa só com as questões de `reviewTargets` (discursivas pendentes não entram). Numeração original. Substitui a tentativa corrigida na tela, mas o resultado dela fica no histórico.
- [x] **Modo estudo (opcional, escolhido ao começar):** objetivas mostram resposta e explicação ao marcar e travam; discursivas têm "comparar com a resposta esperada". O modo trava depois da primeira resposta.
- [x] Histórico marca "revisão" e "estudo". A biblioteca mostra a última prova inteira (ignora revisões).
- [x] Decisões tomadas (sugestões aceitas por padrão): a revisão entra no histórico das 30, marcada; o modo estudo é opcional.
- [x] Testes: unitários (`subsetExam`, compatibilidade de dados antigos) e de navegador (`e2e/revisao.spec.ts`).

**Ainda não verificado:** uso com criança/aluno real (o texto das etiquetas e dos botões pode precisar de ajuste); impressão da tentativa de revisão (imprime só as questões revisadas).

## Fase C, 0.6.1: Onde estudar agora
- [x] Campo opcional `topic` por questão (compatível: bancos sem ele continuam válidos; `docs/file-format.md` e o pedido à IA atualizados). Sem `topic`, vale o título da parte.
- [x] Relatório por assunto: pontos por assunto na prova corrigida e somados nas provas inteiras anteriores, com "Comece por aqui" (feito na 0.6.1).
- [x] Cronômetro opcional e alternativas embaralhadas por tentativa (ids não mudam). Entregue na 0.6.2.

**Decisão tomada:** o `topic` é pedido à IA em toda questão (opcional no arquivo).

## Fase D, 0.7.0: Corrigir o que a IA errou, sem sair do app
- [x] Editar o gabarito e o texto de uma questão no próprio app, com aviso "alterada por você" e opção de desfazer (0.7.0, ADR 0012: camada por cima do banco, até 10 versões anteriores).
- [ ] Revisão do pedido à IA com base nos erros mais comuns do importador (as mensagens de erro mostram o que a IA mais erra). **Adiada**: precisa de erros reais coletados de uso; já entraram as regras do `topic` e de não citar letras.

**Riscos:** custo alto; edição precisa manter o id estável do banco e o histórico coerente.
**Decisão tomada:** a edição cria uma nova versão do mesmo id e guarda as anteriores para desfazer (sua aprovação da sugestão).

## Fase E, 0.8.0: Conteúdo além do texto
- [ ] Imagens nas questões, guardadas no navegador, com **texto alternativo obrigatório**; limite de tamanho; entram no backup.
- [ ] Verificar o impacto no espaço do navegador (aviso em `/dados`).
- [ ] SVG simples só com lista de elementos permitidos (sanitização) — somente se a imagem não bastar.

**Decisão sua (estrutural, exige ADR):** onde guardar imagens (IndexedDB em vez de localStorage) e como entram no backup.

## Fase F, 0.9.0: Distribuição
- [ ] PWA instalável e uso offline.
- [ ] Compartilhar um banco por link ou QR (JSON comprimido no endereço, sem servidor, com limite).
- [ ] Segundo idioma só se houver demanda real (ADR 0005).

## Trilha paralela (não depende de fase)
Itens que dependem de você ou de verificação real:
- [ ] Validar o nome **Ganbaritto** (INPI, WIPO, domínios). Bloqueia divulgação. Resultado parcial do INPI abaixo; faltam WIPO, domínios e a consulta a um agente de propriedade industrial.
- [ ] CI no GitHub verde no primeiro push; proteção de branch; "private vulnerability reporting".
- [ ] Teste com leitor de tela (NVDA/VoiceOver), roteiro em `docs/a11y-checklist.md`.
- [ ] Impressão em papel real (os testes só validam o PDF).
- [ ] Teste com uma família real: o que travou?

### Verificação de marca no INPI (29/11/2026, busca aproximada `ganbaritto~`, 100 de 103 resultados lidos)
- Nenhum registro ou pedido com **Ganbaritto** exato, nem com o radical *ganbat*. Nada em **software** (classe 9) nem em software educacional (42).
- O resultado é dominado pela palavra **GABARITO** (cerca de 22 registros "GABARITO" e dezenas de combinações). Na educação (classes 16, 35 e 41) a titular **INOVA SISTEMA DE ENSINO** tem vários registros em vigor ("GABARITO", "G GABARITO", "CURSO E COLÉGIO GABARITO", "G GABARITO SISTEMA DE ENSINO"). Muitos pedidos de terceiros com "gabarito" estão arquivados ou indeferidos.
- Mais próximos de **Ganbaritto**: **GABARITTO** (classe 42, engenharia/maquetes, em vigor até 17/04/2028; classe 37, em vigor até 05/09/2027) e **GABARITTA** (Uninter, classes 41 e 16, aguardando recurso contra indeferimento).
- Leitura: não há bloqueio evidente, mas "gabarito" é termo muito disputado em educação e a parte distintiva do nome é *ganbatte*. Antes de depositar ou divulgar em escala: ler o despacho do indeferimento da GABARITTA e consultar um agente de propriedade industrial. Não é parecer jurídico.
- **Despacho da GABARITTA (proc. 909592659, classe 41):** indeferida em 17/04/2018 por imitar marcas anteriores ("GABARITA PORTUGUÊS", "gabaritou", "GABARITO EVENTOS"); recurso não provido e decisão mantida em 10/09/2019. Ou seja, o INPI tratou variações de *gabarit-* como colidentes entre si, mesmo com sufixos e atividades diferentes. Isso eleva o risco do nome na classe 41 (educação). Rever a leitura acima nessa direção.
- Pendente: WIPO, domínios (`ganbaritto.com.br`, `.com`, `.app`).

---

## Ponto de retomada
Última versão publicada: 0.6.2. A 0.7.0 (edição de questões e tema escuro como padrão) está pronta para validar. Próximo passo: Fase E (0.8.0, imagens nas questões), que pede decisões suas (ver a fase).
