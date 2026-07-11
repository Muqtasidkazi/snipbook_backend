process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/snipbook_test';
process.env.MONGODB_LAZY_CONNECTION = 'true';
delete process.env.MONGODB_DNS_SERVERS;
