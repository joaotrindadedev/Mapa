# GeoEquipe

Sistema de aprendizado para cadastro de funcionários, acompanhamento de ponto e localização voluntária. React + Vite + JSON Server. O projeto existente foi simplificado; telas, relatórios e cálculos foram reaproveitados.

## Iniciar

Use Node.js 22.12 ou superior (validado com Node 24).

```sh
npm install
npm run dev
```

Abra http://127.0.0.1:5173. O comando inicia Vite e JSON Server juntos. Encerre com Ctrl+C. As portas 5173 e 3000 precisam estar livres; se uma estiver ocupada, encerre a execução anterior do projeto no terminal correspondente.

Também é possível iniciar em terminais separados: `npm run server` e `npm run dev:client`.

Administrador: em /admin/login, identificação **11111111111**, senha **admin123**. Para o funcionário, cadastre uma pessoa em Funcionários e use seu identificador e a senha escolhida na página inicial (/). Não há funcionários fictícios adicionados à base principal.

O login compara dados do JSON Server e guarda somente a identificação do usuário em sessionStorage. As rotas e a API são abertas. As senhas da demonstração ficam legíveis emdb.json. Isso é intencional para aprendizado: não usar dados pessoais ou senhas reais, nem publicar como sistema seguro de produção.

## Onde está cada coisa

```text
src/
  components/
    Layout.jsx       carrega os dados e compartilha com as páginas
    Navbar.jsx       navegação horizontal e menu compacto
    UI.jsx           campos, avisos, modal, paginação e estados vazios
    Modal.jsx        formulário de funcionário
    Maps.jsx         mapa Leaflet
  pages/
    Geral.jsx        dashboard
    Funcionarios.jsx cadastro, busca, filtros, edição e exclusão
    Home.jsx         entrada, intervalo, saída e localização
    Relatorio.jsx    histórico, filtros, detalhes e CSV
    Login.jsx        acesso de funcionário e administrador
    Perfil.jsx       dados pessoais e senha demonstrativa
    Mapa.jsx         posições da equipe
  services/api.js    fetch, login e operações com JSON Server
  time.js            cálculos e formatação de jornada
  csv.js             exportação CSV
  App.jsx            rotas e usuário selecionado
  main.jsx           entrada do React
  index.css          estilos e responsividade
scripts/dev.js       inicia os dois processos
tests/              integração real e cálculos de jornada
 db.json             única base de dados
```

Para uma nova tela, adicione a página e uma rota em App.jsx. Para chamadas de dados, use api.js. As páginas recebem dados, refresh e usuário pelo useOutletContext do React Router. Layout carrega as seis coleções em paralelo e atualiza a cada 30 segundos; após uma alteração, a tela chama refresh.

## Auditoria e simplificação

- Removidos servidor intermediário, armazenamento duplicado, hash de senha, cookies, sessões, limitação de tentativas, middleware e autorização. JSON Server atende diretamente os recursos REST.
- Removidos AuthProvider, hooks de autenticação e de carregamento e guards de rotas. Rotas ficam em App.jsx; estado compartilhado fica em Layout.jsx.
- Pastas server, shared, src/server, src/hooks, src/utils, src/routes e src/layout eliminadas. Layout foi para components; time e csv foram para src, pois são pequenos módulos de domínio reutilizados.
- Removidos os scripts de senha administrativa e fixture do servidor antigo, logo não utilizado e dependências diretas axios e lowdb. lowdb continua como dependência interna do JSON Server.
- Mantidos React Router, Leaflet, Tailwind, componentes realmente reutilizados e testes das regras de jornada. Não foi adicionada biblioteca de interface ou de estado.
- A documentação anterior foi consolidada neste README para não deixar instruções de duas arquiteturas.

## Funcionalidades e regras preservadas

Cadastro, listagem, detalhes, edição, exclusão e inativação de funcionários; busca, filtros, ordenação e paginação. Identificadores e e-mails únicos. Exclusão de pessoas com histórico é impedida; inativação exige fechar o ponto aberto.

Entrada, início/fim de intervalos e saída, com uma jornada por data de entrada em Brasília. A saída exige encerrar o intervalo. O registro guarda uma cópia da jornada vigente, preservando cálculos históricos após mudanças de escala. Horas extras, atraso, saída antecipada, virada de dia e jornadas inconsistentes continuam sendo calculados em time.js. Jornadas abertas não entram nos totais concluídos.

Histórico individual ou da equipe, filtros de data/pessoa/situação, atalhos de período, detalhes e CSV com neutralização de fórmulas. Perfil, alteração da senha de demonstração, mapa e compartilhamento pontual de localização também foram mantidos. A revogação remove as coordenadas. O mapa usa tiles externos do OpenStreetMap; o armazenamento continua exclusivamente no JSON Server.

As regras são verificações da interface de demonstração. Chamadas diretas à API podem contorná-las e operações simultâneas em várias abas não possuem transações ou bloqueios de produção.

## Interface

Header com marca, navegação horizontal, página atual e usuário. Em tablets, a navegação ocupa uma segunda linha; no celular, vira menu expansível. O dashboard combina presença em destaque, três números do dia, pendências, distribuição por departamento e tabela recente.

CSS convencional organizado em um arquivo, mantendo a integração Tailwind existente. Verde profundo (#163c35), superfícies claras (#f5f7f6 e branco), tipografia de sistema, controles de pelo menos 44px, bordas suaves e foco visível. Tabelas de ponto viram linhas agrupadas no celular; formulários e colunas se reorganizam.

## Verificações

```sh
npm test
npm run lint
npm run build
npm run format:check
```

Os testes automatizados cobrem cálculos diurnos/noturnos, intervalos, datas inválidas, exportação e integração real com JSON Server (login, CRUD, ponto completo, localização, preservação do histórico e inativação). A integração cria e remove uma base temporária na porta 3019; não modifica db.json.

Para conferir o build localmente, mantenha `npm run server` em execução e execute `npm run preview` (porta 4173). Em uma hospedagem, o caminho /api precisa apontar para o JSON Server; também é possível definir VITE_API_URL antes do build.

Validação de interface realizada com Playwright e Edge headless sobre uma base temporária: login de administrador e funcionário; cadastro, edição, busca e exclusão; entrada, intervalo, retorno e saída; envio e revogação da localização; histórico, detalhes, filtros de período, CSV e inativação. Dashboard, funcionários, relatórios, mapa, perfil, ponto e histórico foram verificados nas larguras 1440, 1024, 768, 390 e 320px, além da navegação pelo menu mobile. Nenhum erro de React ou overflow horizontal foi detectado. Capturas em [desktop](artifacts/dashboard-desktop.png) e [celular](artifacts/dashboard-mobile.png) usam dados temporários de teste.
