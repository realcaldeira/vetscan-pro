# VetScan Pro 4

Jogo de ultrassonografia veterinária em português com seis casos fictícios. Abra [o simulador](https://vetscan-pro.vercel.app) ou baixe o repositório inteiro e abra `index.html` no navegador. O jogo funciona sem backend e sem bibliotecas externas.

## Como jogar

1. Arraste a sonda sobre o abdômen ou use as setas do teclado. Com Shift, o deslocamento é menor. O gel começa aplicado.
2. Use **Anatomia** para ver os alvos e **Dica** para consultar o histórico e os ajustes sugeridos.
3. Obtenha pelo menos 70% de janela e selecione o plano solicitado. O último paciente exige Doppler colorido.
4. Congele o quadro com o botão ou a barra de espaço. O controle Cine permite rever a sequência recente enquanto a posição e os ajustes permanecem iguais.
5. Nos casos com medida, toque em **Medir** e indique as duas bordas da estrutura. Arraste uma cruz para ajustar. Ative a guia visual em **Dica** para conferir os pontos.
6. Interprete o achado. O melhor resultado de cada caso fica no navegador, até 600 XP por plantão. O menu **Casos** permite repetir um exame.

O botão de download salva o quadro atual em PNG. Use Esc para sair da visualização ampliada.

## Código

- `index.html` e `studio.css` definem a estação de exame responsiva.
- `cases.js` contém os casos, os parâmetros e o mapa esquemático em coordenadas locais.
- `acoustic.js` calcula os cortes, as texturas e os artefatos sintéticos. A escala de cada quadro liga a profundidade aos marcadores de medida.
- `game.js` controla a sonda, o monitor, o histórico Cine, as tarefas e a pontuação.
- `patients.webp` reúne seis imagens ilustrativas de animais geradas por IA.

## Verificação manual

- Em Thor, congele e meça a bexiga. Uma distância de tamanho semelhante fora das bordas deve ser recusada. Revise outro quadro e confira se as cruzes somem.
- Em Luna, registre o eixo longitudinal do rim esquerdo. Em Mel, procure o foco com sombra. Em Max, meça a pequena estrutura no fígado.
- Em Nina, confira que o corte longitudinal não libera a interpretação. Em Bento, confira que o modo B sozinho não basta.
- Finalize os casos, recarregue a página para verificar o placar e use o resumo para iniciar outro plantão.

## Escopo

A posição dos órgãos, a propagação do som, as cores, as medidas, o índice de janela e as tolerâncias são aproximações do jogo. Os quadros são inteiramente sintéticos. Sem validação clínica. Não usar para diagnóstico, certificação ou substituição de supervisão veterinária.
