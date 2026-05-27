import request from 'supertest';
import { app } from '../bridge/index.js'; // Note: we need to export app from index.js

describe('Scholar OS Bridge API', () => {
    it('GET /health should return status ok', async () => {
        const response = await request(app).get('/health');
        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('status', 'ok');
    });

    it('POST /api/v1/task should create a task', async () => {
        // Stub for task creation
        // expect(true).toBe(true);
    });

    it('POST /api/v1/run-macro should execute a macro', async () => {
        // Stub for macro execution
    });

    it('GET /api/v1/tasks/overdue should list overdue tasks', async () => {
        // Stub for overdue tasks
    });
});
