# VetScan Pro 5

Jogo de ultrassonografia veterinária em português com 18 casos fictícios em três níveis. Abra [o simulador](https://vetscan-pro.vercel.app) ou baixe o repositório inteiro e abra `index.html` no navegador. O jogo funciona sem backend e sem bibliotecas externas.

## Como jogar

1. Leia a ficha clínica do paciente: queixa, anamnese, exame físico, exames e solicitação. O aparelho carrega um preset abdominal de acordo com o porte.
2. Arraste a sonda sobre o abdômen ou use as setas do teclado. Com Shift, o deslocamento é menor. O gel começa aplicado.
3. Use **Anatomia** para ver os alvos e **Dica** para consultar os ajustes sugeridos. Examinar sem o guia vale 10 XP de autonomia.
4. Obtenha pelo menos 70% de janela e selecione o plano solicitado. **Auto** restaura ganho, TGC e faixa dinâmica.
5. Congele o quadro com o botão ou a barra de espaço. O controle Cine permite rever a sequência recente.
6. Nos casos com medida, toque em **Medir** e indique as duas bordas da estrutura. Arraste uma cruz para ajustar.
7. Responda à pergunta de achado e à de conduta. O laudo mostra o quadro registrado, a impressão e a pontuação: até 100 XP e três estrelas por caso.

O melhor resultado de cada caso fica no navegador. O menu **Casos** permite repetir um exame. O botão de download salva o quadro atual em PNG. Use Esc para sair da visualização ampliada.

## Casos

| Nível | Pacientes e achados |
| --- | --- |
| 1 · Fundamentos | Thor (bexiga normal, medida), Luna (rim normal, medida), Mel (cálculo vesical), Max (cisto hepático, medida), Nina (baço em plano transversal), Bento (Doppler renal) |
| 2 · Achados comuns | Simba (cistite e sedimento), Salém (nefropatia crônica, medida), Frida (doença renal policística), Mingau (hidronefrose), Mia (lipidose hepática), Belinha (piometra) |
| 3 · Plantão avançado | Bóris (massa vesical, medida), Apolo (massa esplênica, medida), Fred (mucocele biliar), Pingo (intussuscepção), Amora (gestação, medida), Caramelo (líquido livre no AFAST) |

## Código

- `index.html` e `studio.css` definem a estação de exame responsiva.
- `cases.js` contém os órgãos, os casos com ficha clínica, perguntas e laudo, e o preset por porte.
- `acoustic.js` calcula os cortes, as texturas, as lesões e os artefatos sintéticos. A escala de cada quadro liga a profundidade aos marcadores de medida. O fator de porte do paciente multiplica as dimensões e a profundidade dos órgãos.
- `game.js` controla a sonda, o monitor, o histórico Cine, as perguntas, o laudo e a pontuação.
- `patients/` reúne uma foto ilustrativa sintética por paciente.

## Verificação manual

- Em Thor, congele e meça a bexiga. Uma distância de tamanho semelhante fora das bordas deve ser recusada. Revise outro quadro e confira se as cruzes somem.
- Em Nina e Pingo, confira que o corte longitudinal não libera a interpretação. Em Bento, confira que o modo B sozinho não basta.
- Em Bóris e Apolo, meça a lesão e ative o Doppler para ver o sinal de fluxo interno. Em Amora, observe o batimento do embrião ao vivo e no Cine.
- Em Max, mova a sonda para a vesícula biliar e compare com a mucocele de Fred.
- Responda às duas perguntas, confira o laudo, recarregue a página para verificar o placar e use o resumo para iniciar outro plantão.

## Escopo

A posição dos órgãos, a propagação do som, as cores, as medidas, o índice de janela, as tolerâncias, os valores de referência e as condutas são aproximações do jogo. Os quadros e os pacientes são inteiramente sintéticos. Sem validação clínica. Não usar para diagnóstico, certificação ou substituição de supervisão veterinária.
