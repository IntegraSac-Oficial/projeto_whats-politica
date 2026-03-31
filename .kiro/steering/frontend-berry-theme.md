---
inclusion: auto
---

# REGRA OBRIGATÓRIA: Sempre usar o tema frontend-berry

O projeto ativo é o `frontend-berry/`. NUNCA usar componentes, estilos ou padrões do `frontend/` (antigo).

## Padrões obrigatórios do frontend-berry:

- **UI Framework**: MUI v5 (`@mui/material`), NÃO `@material-ui/core`
- **Tema**: Berry Dashboard Template (Berry v3)
- **Cards**: Usar `MainCard` de `ui-component/cards/MainCard`
- **Skeletons**: `SkeletonEarningCard`, `SkeletonTotalGrowthBarChart`, `SkeletonPopularCard`
- **Grid**: `import Grid from '@mui/material/Grid'` com prop `size` (ex: `size={{ xs: 12, md: 6 }}`)
- **Spacing**: Usar `gridSpacing` de `store/constant`
- **Ícones**: `@tabler/icons-react` (ex: `IconDashboard`, `IconUsers`)
- **Auth**: `useAuth` de `hooks/useAuth` (NÃO `AuthContext`)
- **API**: `api` de `services/api`
- **Charts**: `react-apexcharts` importado como `Chart`
- **Estilos**: `sx` prop do MUI v5, `useTheme`, `alpha` de `@mui/material/styles`
- **Cores**: Usar `theme.palette.*` do Berry
- **Layout**: `Stack`, `Box`, `Grid` do MUI v5
- **Tipografia**: `variant="h1"` a `variant="h6"`, `variant="subtitle1"`, `variant="body1"`, `variant="caption"`

## NÃO usar:
- `makeStyles` (padrão antigo do MUI v4)
- `@material-ui/core` (pacote antigo)
- Componentes do `frontend/src/components/`
- `AuthContext` do frontend antigo
- `i18n` do frontend antigo (usar strings diretas em pt-BR)

## Estrutura de arquivos:
- Views: `frontend-berry/src/views/helpchat/`
- Menu: `frontend-berry/src/menu-items/helpchat.js`
- Rotas: `frontend-berry/src/routes/MainRoutes.jsx`
- Hooks: `frontend-berry/src/hooks/`
- Services: `frontend-berry/src/services/`
