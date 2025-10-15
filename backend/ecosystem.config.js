module.exports = {
  apps: [
    {
      name: "backend-dev",
      script: "npm",
      args: "start",
      interpreter: "none",
      watch: false,
      env: {
        NODE_ENV: "development",
      },
    },
  ],
};
