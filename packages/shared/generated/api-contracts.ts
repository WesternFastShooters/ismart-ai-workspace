/* eslint-disable */
/**
 * This file is auto-generated from apps/api/openapi/openapi.yaml.
 * Do not edit it by hand.
 */

export interface paths {
    "/api/ai/chat": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["postAiChat"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/ai/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getAiStatus"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/bugs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["queryBugs"];
        put?: never;
        post: operations["createBug"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/knowledge/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["searchKnowledge"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/milestones": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listMilestones"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/projects/dashboard": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getProjectDashboard"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/requirements": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getRequirementPool"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/requirements/views/chart": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getRequirementChart"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/requirements/views/gantt": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getRequirementGantt"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/requirements/views/tree": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getRequirementTree"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/revenue/related-projects": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getRelatedProjects"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/revenue/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getRevenueSummary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/tasks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listTasks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getHealth"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        AiChatMessage: {
            content: string;
            /** @enum {string} */
            role: "system" | "user" | "assistant";
        };
        AiChatRequest: {
            messages: components["schemas"]["AiChatMessage"][];
            temperature?: number;
        };
        AiChatResponse: {
            content: string | null;
            isEnabled: boolean;
            mode: string;
            model: string;
        };
        AiStatus: {
            isEnabled: boolean;
            mode: string;
            model: string;
        };
        AnalyticChartDatum: {
            category?: string;
            label: string;
            value: number;
        };
        BugEntity: {
            assigneeId: string;
            createdAt: string;
            dueDate: string;
            id: string;
            projectId: string;
            severity: string;
            status: string;
            title: string;
        };
        BugQueryResponse: {
            highCount: number;
            items: components["schemas"]["BugTableItem"][];
            openCount: number;
            rangeLabel: string;
            total: number;
        };
        BugTableItem: {
            assigneeName: string;
            createdAt: string;
            id: string;
            severity: string;
            status: string;
            title: string;
        };
        ChartItemsResponse: {
            items: components["schemas"]["AnalyticChartDatum"][];
        };
        Citation: {
            id: string;
            snippet: string;
            source: string;
            title: string;
        };
        CreateBugRequest: {
            assigneeName: string;
            severity: string;
            title: string;
        };
        CreateBugResponse: {
            bug: components["schemas"]["BugEntity"];
            item: components["schemas"]["BugTableItem"];
        };
        GanttItemsResponse: {
            items: components["schemas"]["GanttTaskItem"][];
        };
        GanttTaskItem: components["schemas"]["RequirementListItem"];
        KnowledgeSearchResponse: {
            citations: components["schemas"]["Citation"][];
            retrievalHit?: components["schemas"]["RetrievalHit"] | null;
            summary: string;
        };
        MetricCardItem: {
            key: string;
            label: string;
            trend?: string;
            value: string;
        };
        MilestoneListItem: {
            description: string;
            dueDate: string;
            id: string;
            order: number;
            ownerName: string;
            progress: number;
            projectName: string;
            status: string;
            title: string;
        };
        ProjectDashboardCard: {
            bugCount: number;
            id: string;
            milestoneCount: number;
            openTaskCount: number;
            orgName: string;
            ownerName: string;
            projectName: string;
            requirementCount: number;
            riskMilestoneCount: number;
            status: string;
            taskCount: number;
            timeRange: string;
        };
        ProjectDashboardResponse: {
            projectCards: components["schemas"]["ProjectDashboardCard"][];
            summaryCards: components["schemas"]["MetricCardItem"][];
        };
        RelatedProjectRow: {
            id: string;
            ownerName: string;
            projectName: string;
            projectTime: string;
            status: string;
        };
        RequirementListItem: {
            endDate: string;
            id: string;
            ownerName: string;
            parentId?: string;
            priority: string;
            progress: number;
            projectName: string;
            startDate: string;
            status: string;
            title: string;
        };
        RequirementPoolTableResponse: {
            items: components["schemas"]["RequirementListItem"][];
            kanbanItems: components["schemas"]["RequirementListItem"][];
        };
        RetrievalHit: {
            conversationId: string;
            createdAt: string;
            id: string;
            matchedDocumentIds: string[];
            query: string;
        };
        RevenuePoint: {
            month: string;
            revenue: number;
            target: number;
        };
        RevenueSummaryResponse: {
            latestRevenue: number;
            latestTarget: number;
            orgName: string;
            points: components["schemas"]["RevenuePoint"][];
            relatedProjectIds: string[];
            yoy: number;
        };
        TaskListItem: {
            assigneeName: string;
            dueDate: string;
            id: string;
            parentId?: string;
            priority: string;
            progress: number;
            projectName: string;
            startDate: string;
            status: string;
            title: string;
        };
        TreeItemsResponse: {
            items: components["schemas"]["TreeTableItem"][];
        };
        TreeTableItem: components["schemas"]["RequirementListItem"] & {
            children?: components["schemas"]["TreeTableItem"][];
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    postAiChat: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AiChatRequest"];
            };
        };
        responses: {
            /** @description Chat response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AiChatResponse"];
                };
            };
        };
    };
    getAiStatus: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description AI provider status */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AiStatus"];
                };
            };
        };
    };
    queryBugs: {
        parameters: {
            query?: {
                q?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Bug query response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BugQueryResponse"];
                };
            };
        };
    };
    createBug: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateBugRequest"];
            };
        };
        responses: {
            /** @description Created bug response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CreateBugResponse"];
                };
            };
        };
    };
    searchKnowledge: {
        parameters: {
            query: {
                conversationId: string;
                query: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Knowledge search response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KnowledgeSearchResponse"];
                };
            };
        };
    };
    listMilestones: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Milestone list */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["MilestoneListItem"][];
                    };
                };
            };
        };
    };
    getProjectDashboard: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Project dashboard */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProjectDashboardResponse"];
                };
            };
        };
    };
    getRequirementPool: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Requirement pool */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RequirementPoolTableResponse"];
                };
            };
        };
    };
    getRequirementChart: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Requirement chart view */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChartItemsResponse"];
                };
            };
        };
    };
    getRequirementGantt: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Requirement gantt view */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GanttItemsResponse"];
                };
            };
        };
    };
    getRequirementTree: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Requirement tree view */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TreeItemsResponse"];
                };
            };
        };
    };
    getRelatedProjects: {
        parameters: {
            query: {
                orgName: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Related projects */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["RelatedProjectRow"][];
                    };
                };
            };
        };
    };
    getRevenueSummary: {
        parameters: {
            query: {
                orgName: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Revenue summary */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RevenueSummaryResponse"];
                };
            };
        };
    };
    listTasks: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Task list */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        items: components["schemas"]["TaskListItem"][];
                    };
                };
            };
        };
    };
    getHealth: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description API runtime health */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        ok: boolean;
                        runtime: string;
                    };
                };
            };
        };
    };
}
