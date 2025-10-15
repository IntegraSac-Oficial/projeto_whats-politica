import React from "react";
import TableCell from "@material-ui/core/TableCell";
import TableRow from "@material-ui/core/TableRow";
import Skeleton from "@material-ui/lab/Skeleton";
import { makeStyles } from "@material-ui/core";

const useStyles = makeStyles((theme) => ({
  customTableCell: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  leftAligned: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-start",
  },
  centerAligned: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  actionsCell: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing(1),
  },
  tableCellAvatar: {
    width: 50,
    minWidth: 50,
    padding: theme.spacing(0.5),
  },
  tableCellName: {
    minWidth: 100,
    maxWidth: 200,
  },
  tableCellNumber: {
    minWidth: 100,
    width: "auto",
  },
  tableCellEmail: {
    minWidth: 100,
    width: "auto",
  },
  tableCellWhatsapp: {
    minWidth: 100,
    width: "auto",
  },
  tableCellStatus: {
    width: 80,
    minWidth: 80,
  },
  tableCellActions: {
    minWidth: 160,
    width: 160,
  },
}));

const TableRowSkeleton = ({ avatar, columns, contactsLayout }) => {
  const classes = useStyles();

  if (contactsLayout) {
    return (
      <TableRow>
        {/* Avatar Cell */}
        <TableCell
          className={classes.tableCellAvatar}
          style={{ paddingRight: 0 }}
        >
          <Skeleton animation="wave" variant="circle" width={40} height={40} />
        </TableCell>

        {/* Nome */}
        <TableCell className={classes.tableCellName}>
          <div className={classes.leftAligned}>
            <Skeleton animation="wave" height={24} width="90%" />
          </div>
        </TableCell>

        {/* Número WhatsApp */}
        <TableCell className={classes.tableCellNumber} align="center">
          <div className={classes.centerAligned}>
            <Skeleton animation="wave" height={24} width="90%" />
          </div>
        </TableCell>

        {/* Email */}
        <TableCell className={classes.tableCellEmail} align="center">
          <div className={classes.centerAligned}>
            <Skeleton animation="wave" height={24} width="90%" />
          </div>
        </TableCell>

        {/* Nome WhatsApp */}
        <TableCell className={classes.tableCellWhatsapp} align="center">
          <div className={classes.centerAligned}>
            <Skeleton animation="wave" height={24} width="90%" />
          </div>
        </TableCell>

        {/* Status */}
        <TableCell className={classes.tableCellStatus} align="center">
          <div className={classes.centerAligned}>
            <Skeleton
              animation="wave"
              variant="circle"
              width={24}
              height={24}
            />
          </div>
        </TableCell>

        {/* Ações */}
        <TableCell className={classes.tableCellActions} align="center">
          <div className={classes.actionsCell}>
            <Skeleton
              animation="wave"
              variant="circle"
              width={24}
              height={24}
            />
            <Skeleton
              animation="wave"
              variant="circle"
              width={24}
              height={24}
            />
            <Skeleton
              animation="wave"
              variant="circle"
              width={24}
              height={24}
            />
            <Skeleton
              animation="wave"
              variant="circle"
              width={24}
              height={24}
            />
          </div>
        </TableCell>
      </TableRow>
    );
  }

  return (
    <>
      <TableRow>
        {avatar && (
          <>
            <TableCell style={{ paddingRight: 0 }}>
              <Skeleton
                animation="wave"
                variant="circle"
                width={40}
                height={40}
              />
            </TableCell>
            <TableCell>
              <Skeleton animation="wave" height={30} width={80} />
            </TableCell>
          </>
        )}
        {Array.from({ length: columns }, (_, index) => (
          <TableCell align="center" key={index}>
            <div className={classes.customTableCell}>
              <Skeleton
                align="center"
                animation="wave"
                height={30}
                width={80}
              />
            </div>
          </TableCell>
        ))}
      </TableRow>
    </>
  );
};

export default TableRowSkeleton;
