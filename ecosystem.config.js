const sharedEnv = {
	ADDRESS: 'http://192.168.2.73:',
	SEPARATOR: '%pilesofrocks%',
	SIGNATURE: '%pilesofSignatures%',

	DB_HOST: '192.168.2.2',
	DB_PORT: 5434,
	DB_USER: 'postgres',
	DB_PASSWORD: 'Qzpmal10',

	GRAPH_API_TENANT_ID: 'aa89f9ba-7480-4b30-99eb-39706e8e8488',
	GRAPH_API_CLIENT_ID: '36d4713a-43d9-4c90-a4af-d9e25bac74aa',
	GRAPH_API_SCOPE: 'https://graph.microsoft.com/.default',
	GRAPH_API_CLIENT_SECRET_KEY: 'QUc8Q~4n5BXyY2mjrKxaKsLWoI_rP0FE_6AHUdwu',
	GRAPH_API_GRANT_TYPE: 'client_credentials',
};

module.exports = {
	apps: [
		{
			name: 'roterranet-api',
			script: './app.js',
			cwd: __dirname,
			env: {
				...sharedEnv,
				PORT: 9090,
				DB_NAME: 'roterranet',
				ENABLE_SCHEDULED_JOBS: 'true',
				REACT_CLIENT_PATH_1: 'http://192.168.2.73:3000/',
			},
		},
		{
			name: 'usa-api',
			script: './app.js',
			cwd: __dirname,
			env: {
				...sharedEnv,
				PORT: 9091,
				DB_NAME: 'usa',
				ENABLE_SCHEDULED_JOBS: 'false',
				REACT_CLIENT_PATH_1: 'http://192.168.2.73:3001/',
			},
		},
	],
};

// pm2 start ecosystem.config.js --only roterranet-api,usa-api
// pm2 startup
// pm2 save

