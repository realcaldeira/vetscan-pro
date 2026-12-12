# VetScan Pro 7.0

Jogo de ultrassonografia veterinária em português com 18 casos fictícios em três níveis. Abra [o simulador](https://vetscan-pro.vercel.app) ou baixe o repositório inteiro e abra `index.html` no navegador. O jogo funciona sem backend e sem bibliotecas externas.

## Como jogar

1. Leia a ficha clínica do paciente: queixa, anamnese, exame físico, exames e solicitação. O aparelho carrega um preset abdominal de acordo com o porte.
2. Arraste a sonda sobre o abdômen ou use as setas do teclado. Com Shift, o deslocamento é menor. O gel começa aplicado.
3. Use **Anatomia** para ver os alvos e **Dica** para consultar os ajustes sugeridos. Examinar sem o guia vale 10 XP de autonomia.
4. Obtenha pelo menos 70% de janela e selecione o plano solicitado. **Auto** restaura ganho, TGC e faixa dinâmica.
5. Congele o quadro com o botão ou a barra de espaço. Use **Cine** para rever a varredura recente. As setas passam um quadro por vez e o botão de velocidade alterna entre 1×, 0,5× e 0,25×. Cada quadro recupera a posição da sonda e os ajustes originais. **Retomar** volta à última posição ao vivo.
6. Nos casos com medida, toque em **Medir** e indique as duas bordas da estrutura. Arraste uma cruz para ajustar.
7. Responda à pergunta de achado e à de conduta. O laudo mostra o quadro registrado, a impressão e a pontuação: até 100 XP e três estrelas por caso.

O melhor resultado de cada caso fica no navegador. O menu **Casos** permite repetir um exame. O botão de download salva o quadro atual em PNG. Use Esc para sair da visualização ampliada.

## Atlas de exames reais

Abra **Exames reais** na ficha ou **Atlas** na barra superior. Selecione um exame e toque na estrutura pedida. Pelo teclado, use Tab até a imagem, as setas para posicionar o cursor e Enter para confirmar. **Mostrar área** revela a resposta sem contar um acerto. O navegador salva o total de imagens resolvidas separadamente do XP.

**Comparar** mostra o quadro do paciente ativo ao lado da referência ou abaixo dela em telas pequenas. No laudo, o botão usa o registro final. Navegar pelo Atlas mantém a varredura atual. Os pacientes, equipamentos, planos e achados dos artigos podem diferir dos casos simulados. As marcações didáticas são aproximadas e não foram validadas por especialistas.

## Explorar o exame

- Em **Ajustes avançados**, escolha a sonda microconvexa para um setor que se abre com a profundidade ou linear para feixes paralelos com campo de até 6 cm. As duas opções usam a mesma escala física para medir. O Cine restaura também o tipo de sonda de cada quadro.
- Na varredura, a intensidade das interfaces varia com a direção dos feixes. Observe o reforço atrás da bexiga e a sombra do cálculo em Mel.

- Em Bento, abra **Doppler** e toque no setor para mover a região de amostragem. O botão **Centralizar** restaura a posição da caixa. Mude a escala de velocidade simulada para observar a inversão de cores quando o fluxo excede o limite selecionado.
- A curva **RESP** acompanha a fase respiratória do corte simulado. A rotação e a inclinação mudam a seção do volume de cada órgão.
- O Cine guarda até cinco segundos, limitado a 48 quadros e 24 MiB de dados de pixel. Remover o gel ou trocar de paciente descarta a sequência. No celular, amplie o monitor e gire a tela para usar os controles laterais.
- A pontuação da versão 5 continua disponível no mesmo navegador e endereço.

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

## Testes automáticos

Execute `node --test tests/scan.test.cjs` com Node.js 20 ou superior. A suíte verifica o enquadramento dos 18 casos, a escala das medidas a resposta do Doppler, o campo da sonda linear e a integridade dos arquivos do Atlas.

## Verificação manual

- Em Thor, congele e meça a bexiga. Uma distância de tamanho semelhante fora das bordas deve ser recusada. Revise outro quadro e confira se as cruzes somem.
- Em Nina e Pingo, confira que o corte longitudinal não libera a interpretação. Em Bento, confira que o modo B sozinho não basta.
- Em Bóris e Apolo, meça a lesão e ative o Doppler para ver o sinal de fluxo interno. Em Amora, observe o batimento do embrião ao vivo e no Cine.
- Em Max, mova a sonda para a vesícula biliar e compare com a mucocele de Fred.
- Responda às duas perguntas, confira o laudo, recarregue a página para verificar o placar e use o resumo para iniciar outro plantão.
- Varie a profundidade e a posição da sonda durante a varredura. Congele, volte a um quadro anterior e confira a régua, o plano e a posição. Retome e confirme a volta à última posição ao vivo.
- Em Bóris, verifique as extremidades da base da massa na parede curva. Em Bento, confira que mover a caixa e alterar a escala muda a imagem colorida.

## Escopo

A posição dos órgãos, a propagação do som, as cores, as medidas, o índice de janela, as tolerâncias, os valores de referência e as condutas são aproximações do jogo. Os quadros gerados pela sonda e os pacientes do jogo são sintéticos. O Atlas exibe imagens clínicas publicadas. Sem validação clínica. Não usar para diagnóstico, certificação ou substituição de supervisão veterinária.

## Créditos do Atlas

As figuras abaixo são dos autores de cada publicação, sob [Creative Commons Atribuição 4.0](https://creativecommons.org/licenses/by/4.0/). Os painéis foram extraídos dos artigos, recortados ou redimensionados conforme necessário e convertidos para WebP. O jogo sobrepõe marcações de treino. Os autores dos artigos não participaram da elaboração dos exercícios.

| Caso associado | Exame real | Fonte e autores | Figura |
| --- | --- | --- | --- |
| Thor | Cão · Bexiga | © Kim e Kim · 2024 · Veterinary Sciences | [3B](https://doi.org/10.3390/vetsci11060263) |
| Luna | Gato · Rim | © Martinez et al. · 2022 · Frontiers in Veterinary Science | [1A](https://doi.org/10.3389/fvets.2022.887746) |
| Mel | Gato · Bexiga | © Puccinelli et al. · 2021 · Veterinary Sciences | [1c](https://doi.org/10.3390/vetsci8070125) |
| Max | Gato · Fígado | © Assawarachan et al. · 2022 · Animals | [1A](https://doi.org/10.3390/ani12233278) |
| Nina | Gato · Baço | © González Pérez et al. · 2026 · Veterinary Sciences | [1A](https://doi.org/10.3390/vetsci13111142) |
| Bento | Cão · Doppler renal | © Hanazono et al. · 2022 · Animals | [1A](https://doi.org/10.3390/ani12091175) |
| Simba | Gato · Bexiga | © Puccinelli et al. · 2021 · Veterinary Sciences | [1a](https://doi.org/10.3390/vetsci8070125) |
| Salém | Gato · Rim | © Song et al. · 2025 · Frontiers in Veterinary Science | [1B](https://doi.org/10.3389/fvets.2025.1632324) |
| Frida | Gato · Rim | © Lee et al. · 2026 · Frontiers in Veterinary Science | [2B](https://doi.org/10.3389/fvets.2025.1701832) |
| Mingau | Gato · Pelve renal | © Kwon et al. · 2022 · Frontiers in Veterinary Science | [1C](https://doi.org/10.3389/fvets.2021.796638) |
| Mia | Gato · Fígado | © González Pérez et al. · 2026 · Veterinary Sciences | [4A](https://doi.org/10.3390/vetsci13111142) |
| Belinha | Cadela · Útero | © Bracco et al. · 2026 · Frontiers in Veterinary Science | [6](https://doi.org/10.3389/fvets.2026.1717774) |
| Bóris | Cão · Bexiga | © De Oliveira et al. · 2025 · Animals | [1A](https://doi.org/10.3390/ani15091223) |
| Apolo | Cão · Baço | © Ercolin et al. · 2024 · Animals | [2A](https://doi.org/10.3390/ani14020312) |
| Fred | Cão · Vesícula biliar | © Tamura et al. · 2022 · Frontiers in Veterinary Science | [2A](https://doi.org/10.3389/fvets.2022.854042) |
| Pingo | Cão · Intestino | © An et al. · 2024 · Frontiers in Veterinary Science | [1A](https://doi.org/10.3389/fvets.2024.1440942) |
| Amora | Cadela · Gestação | © Bracco et al. · 2026 · Frontiers in Veterinary Science | [8](https://doi.org/10.3389/fvets.2026.1717774) |
| Caramelo | Cão · Líquido livre | © Tamura et al. · 2022 · Frontiers in Veterinary Science | [2C](https://doi.org/10.3389/fvets.2022.854042) |
