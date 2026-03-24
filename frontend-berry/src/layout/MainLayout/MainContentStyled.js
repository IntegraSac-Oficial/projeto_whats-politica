// material-ui
import { styled } from '@mui/material/styles';

// project imports
import { MenuOrientation } from 'config';
import { drawerWidth } from 'store/constant';

// ==============================|| MAIN LAYOUT - STYLED ||============================== //

const MainContentStyled = styled('main', {
  shouldForwardProp: (prop) => prop !== 'open' && prop !== 'menuOrientation' && prop !== 'borderRadius'
})(({ theme, open, menuOrientation, borderRadius }) => {
  const isHorizontal = menuOrientation === MenuOrientation.HORIZONTAL;

  return {
    backgroundColor: theme.vars.palette.grey[100],
    ...theme.applyStyles('dark', {
      backgroundColor: theme.vars.palette.dark[800]
    }),
    minWidth: '1%',
    width: '100%',
    minHeight: 'calc(100vh - 88px)',
    flexGrow: 1,
    padding: 20,
    marginTop: 64,
    marginRight: 20,
    borderRadius: `${borderRadius}px`,

    // Horizontal mode: no sidebar offset
    ...(isHorizontal && {
      marginLeft: 20
    }),

    // Vertical mode: sidebar offset
    ...(!isHorizontal && {
      ...(!open && {
        transition: theme.transitions.create('margin', {
          easing: theme.transitions.easing.sharp,
          duration: theme.transitions.duration.shorter + 200
        }),
        [theme.breakpoints.up('md')]: {
          marginLeft: -(drawerWidth - 72),
          width: `calc(100% - ${drawerWidth}px)`
        }
      }),
      ...(open && {
        transition: theme.transitions.create('margin', {
          easing: theme.transitions.easing.easeOut,
          duration: theme.transitions.duration.shorter + 200
        }),
        marginLeft: 0,
        width: `calc(100% - ${drawerWidth}px)`
      })
    }),

    [theme.breakpoints.down('md')]: {
      marginLeft: 10,
      marginRight: 10,
      padding: 8,
      paddingBottom: 0,
      marginTop: 56
    },
    [theme.breakpoints.down('sm')]: {
      marginLeft: 4,
      marginRight: 4,
      padding: 8,
      paddingBottom: 0,
      marginTop: 56
    }
  };
});

export default MainContentStyled;
