import React from "react";
import { makeStyles } from "@material-ui/core";
import MarkdownWrapper from "../../MarkdownWrapper";

const useStyles = makeStyles((theme) => ({
  templateMessage: {
    padding: "4px",
  },

  templateContent: {
    fontSize: "14px",
    lineHeight: "1.5",
    wordBreak: "break-word",
    marginBottom: "4px",
    "& p": {
      margin: "8px 0",
    },
    "& strong, & b": {
      fontWeight: 600,
    },
    "& em, & i": {
      fontStyle: "italic",
    },
  },

  templateButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "6px 8px",
    margin: "8px 0 0 0",
    borderRadius: "8px",
    border: `1px solid ${theme.palette.divider}`,
    backgroundColor: theme.mode === "light" ? "#ffffff" : "#202c33",
    color: theme.palette.text.primary,
    cursor: "pointer",
    textDecoration: "none",
    fontWeight: 500,
    fontSize: "14px",
    textAlign: "center",
    width: "100%",
    boxShadow: "0 1px 2px rgba(0, 0, 0, 0.1)",
    transition: "all 0.2s ease",
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
      boxShadow: "0 2px 4px rgba(0, 0, 0, 0.2)",
    },
  },

  buttonIcon: {
    display: "inline-flex",
    alignItems: "center",
    marginRight: "8px",
    fontSize: "16px",
    lineHeight: 1,
  },

  buttonText: {
    flex: 1,
    textAlign: "center",
  },

  templateFooter: {
    color:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.6)"
        : "rgba(255, 255, 255, 0.6)",
    fontStyle: "italic",
    marginBottom: "8px",
    paddingBottom: "8px",
    borderBottom: `1px solid ${theme.palette.divider}`,
    fontSize: "12px",
  },
}));

const StructuredMessage = ({ text }) => {
  const classes = useStyles();

  if (!text || !text.startsWith("[TEMPLATE]")) {
    return null;
  }

  const lines = text.split("\n");

  let contentText = "";
  let footerText = "";
  let buttons = [];

  for (let idx = 1; idx < lines.length; idx++) {
    const line = lines[idx];

    if (line.trim() === "") {
      continue;
    } else if (line.startsWith("_") && line.endsWith("_")) {
      footerText = line.slice(1, -1);
    } else if (
      line.startsWith("🔗") ||
      line.startsWith("📞") ||
      line.startsWith("⚡")
    ) {
      const buttonMatch = line.match(/^\S+\s\*(.*?)\*$/);
      if (buttonMatch) {
        const buttonText = buttonMatch[1];
        const urlMatch =
          lines[idx + 1] && lines[idx + 1].match(/^(https?:\/\/\S+)$/);
        const buttonUrl = urlMatch ? urlMatch[1] : null;

        buttons.push({
          text: buttonText,
          url: buttonUrl,
          type: line.charAt(0),
        });

        if (urlMatch) idx++;
      } else {
        const simpleMatch = line.match(/^\S+\s*(.*?)$/);
        if (simpleMatch) {
          buttons.push({
            text: simpleMatch[1],
            url:
              lines[idx + 1] && /^https?:\/\//.test(lines[idx + 1])
                ? lines[idx + 1]
                : null,
            type: line.charAt(0),
          });

          if (lines[idx + 1] && /^https?:\/\//.test(lines[idx + 1])) idx++;
        }
      }
    } else if (!line.startsWith("http")) {
      contentText += line + "\n";
    }
  }

  if (contentText.trim() === "" && lines.length > 2) {
    contentText = lines
      .slice(
        1,
        lines.indexOf(
          lines.find(
            (l) =>
              l.startsWith("_") ||
              l.startsWith("🔗") ||
              l.startsWith("📞") ||
              l.startsWith("⚡")
          ) || lines.length
        )
      )
      .filter((l) => l.trim() !== "")
      .join("\n");
  }

  const getButtonIcon = (type) => {
    switch (type) {
      case "🔗":
        return "🔗";
      case "📞":
        return "📞";
      case "⚡":
        return "⚡";
      default:
        return "";
    }
  };

  return (
    <div className={classes.templateMessage}>
      {contentText.trim() && (
        <div className={classes.templateContent}>
          <MarkdownWrapper>{contentText.trim()}</MarkdownWrapper>
        </div>
      )}

      {footerText && (
        <div className={classes.templateFooter}>{footerText}</div>
      )}

      {buttons.length > 0 && (
        <div>
          {buttons.map((button, idx) => {
            const buttonIcon = getButtonIcon(button.type);
            if (button.url) {
              return (
                <a
                  key={`btn-${idx}`}
                  href={button.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={classes.templateButton}
                >
                  {buttonIcon && (
                    <span className={classes.buttonIcon}>{buttonIcon}</span>
                  )}
                  <span className={classes.buttonText}>{button.text}</span>
                </a>
              );
            } else {
              return (
                <div key={`btn-${idx}`} className={classes.templateButton}>
                  {buttonIcon && (
                    <span className={classes.buttonIcon}>{buttonIcon}</span>
                  )}
                  <span className={classes.buttonText}>{button.text}</span>
                </div>
              );
            }
          })}
        </div>
      )}
    </div>
  );
};

export default StructuredMessage; 