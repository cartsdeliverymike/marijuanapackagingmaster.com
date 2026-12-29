module.exports = {
  apps: [
    {
      name: 'mpm-portal',
      script: 'server/index.mjs',
      cwd: __dirname + '/..',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      error_file: 'deploy/pm2-error.log',
      out_file: 'deploy/pm2-out.log',
      merge_logs: true,
      time: true,
    },
  ],
};
