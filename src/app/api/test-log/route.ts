import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
    try {
        // Test creating a log entry
        const testLog = await db.apiCallLog.create({
            data: {
                apiType: 'SYSTEM',
                feature: '测试',
                apiName: '测试API',
                apiUrl: '/api/test',
                httpMethod: 'GET',
                requestPayload: JSON.stringify({ test: true }),
                status: 'SUCCESS',
                httpStatusCode: 200,
            },
        })

        return NextResponse.json({
            success: true,
            message: 'Test log created',
            logId: testLog.id,
        })
    } catch (error) {
        console.error('Test log creation failed:', error)
        return NextResponse.json(
            {
                error: 'Failed to create test log',
                details: error instanceof Error ? error.message : String(error),
            },
            { status: 500 }
        )
    }
}
