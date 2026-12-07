import React from "react";
import CircularProgress from "@mui/material/CircularProgress";
import Box from "@mui/material/Box";

function Loader({ label = "Loading" }) {
  return (
    <Box
      sx={{
        display: "flex",
        width: "inherit",
        height: "inherit",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <CircularProgress aria-label={label} />
    </Box>
  );
}

export default Loader;
