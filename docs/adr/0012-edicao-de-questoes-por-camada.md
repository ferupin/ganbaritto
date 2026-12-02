# 0012. Edição de questões por camada, com desfazer

**Status:** Aceito, versão 0.7.0.

## Contexto
Bancos gerados por IA às vezes trazem um gabarito errado, uma alternativa mal escrita ou uma explicação confusa. Refazer o banco inteiro por causa de uma questão é pesado, e o público (pais e alunos) não deve ter que mexer em JSON.

## Decisão
A edição **não altera o banco**. Cada questão alterada vira uma entrada numa camada guardada à parte (`examgen.v1.edits.<idDoBanco>`), com a versão atual, até 10 versões anteriores e a data. O banco que o app mostra é o original com essa camada por cima (`applyEdits`).

- O `id` e o tipo da questão não mudam. A tabela não é editável nesta versão.
- O que se salva passa por `validateExam`, as mesmas regras do importador (enunciado, gabarito que existe, barras de LaTeX...). Erro volta em português, no próprio editor.
- **Desfazer** volta uma versão; sem versão anterior, volta ao original. **Voltar ao original** descarta tudo (com confirmação). Salvar uma questão igual ao original tira a marca "Alterada por você".
- Vale para exemplos e para bancos importados, porque o original nunca é tocado.
- A camada entra no backup (campo opcional `edits`; o formato continua na versão 1, e backups antigos seguem válidos), sai junto com o banco removido da biblioteca, e o arquivo baixado de um banco leva as correções.

## Histórico coerente
Cada registro do histórico guarda o resultado da época e não é recalculado. O resultado da tentativa corrigida na tela usa o gabarito atual (o editor avisa isso). A tentativa em andamento não é recarregada ao editar.

## Consequências
Reversível e seguro, sem duplicar bancos. Em troca, quem edita muito depende do backup para não perder as correções (como todo o resto). Questões editadas com o `topic` mudado entram nos relatórios por assunto com o novo nome.

## Alternativas consideradas
- Alterar o banco salvo: perde o original e o desfazer.
- Criar uma cópia do banco a cada edição: duplica tudo e quebra o histórico (id diferente).
