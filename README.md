# Game Time — v40.6

Estatísticas de jogos de tabuleiro e premiações, em GitHub Pages. Esta entrega acrescenta ordenação determinística de empates, tipo de temporada para novos cadastros e confirmação de congelamento antecipado. Não altera fórmulas nem snapshots existentes.

## Instalação

1. Faça backup do repositório e exporte os cadastros administrativos e o histórico público.
2. Extraia este pacote na raiz do repositório, mesclando `docs/` e `tests/`. Não apague a pasta `docs/data/`, o favicon, scripts ou workflows existentes. O pacote é uma atualização, não uma instalação autossuficiente.
3. Confira o diff no Git antes do commit. Configure GitHub Pages conforme o workflow existente (GitHub Actions, se utilizado).
4. Aguarde o deploy e confira a página pública, `/admin/` e `/awards.html`. Faça uma atualização forçada se necessário.

## Documentação

- [Manual público e administrativo](manual/USO.md)
- [Indicadores e premiações](manual/INDICADORES.md)
- [Arquitetura e arquivos](manual/ARQUITETURA.md)
- [Manutenção, recuperação e homologação](manual/MANUTENCAO.md)
- [Resultados dos testes desta entrega](manual/TESTES.md)

**Atenção:** o login administrativo é uma barreira visual, não segurança de servidor. Arquivos publicados no GitHub Pages podem ser acessados diretamente. Não publique snapshots antes da cerimônia se quiser preservar a surpresa. Não coloque tokens ou senhas em arquivos públicos.
