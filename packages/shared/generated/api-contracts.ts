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
    "/api/workbench/catalog": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getWorkbenchCatalog"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/workbench/delta/execute": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["postWorkbenchDeltaExecute"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/workbench/delta/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["postWorkbenchDeltaPreview"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/workbench/query": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["postWorkbenchQuery"];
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
        BlockAction: {
            actionType: string;
            dataShape: string;
            payload: {
                [key: string]: unknown;
            };
            rendererType: string;
            target: components["schemas"]["BlockActionTarget"];
            widgetId: string;
            workspaceId?: string;
        };
        BlockActionTarget: {
            entity: string;
            field?: string;
            id?: string;
            ids?: string[];
        };
        BlockDefinitionDescriptor: {
            blockType: string;
            capabilities: {
                [key: string]: boolean;
            };
            dataShape: string;
            entity: string;
            rendererType: string;
            supportedActions: string[];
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
        Citation: {
            id: string;
            snippet: string;
            source: string;
            title: string;
        };
        CommandDefinition: {
            deltaType: string;
            entity: string;
            requiredPermissions: string[];
            requiresApprovalRule: boolean;
            requiresPreview: boolean;
            supportedRendererTypes: string[];
            writableFields: string[];
        };
        CommandPreview: {
            changes: components["schemas"]["CommandPreviewChange"][];
            deltaType: string;
            entity: string;
            summary: string;
            targetIds: string[];
        };
        CommandPreviewChange: {
            after: unknown;
            before: unknown;
            field: string;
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
        DataGridColumnSchema: {
            editable: boolean;
            editor?: components["schemas"]["EditorDefinition"];
            key: string;
            label: string;
            valueType: string;
            width?: number;
        };
        DataGridRow: {
            id: string;
            values: {
                [key: string]: unknown;
            };
            version?: number;
        };
        DataGridSlicePayload: components["schemas"]["SlicePayload"] & {
            data?: {
                rows: components["schemas"]["DataGridRow"][];
            };
            /** @enum {string} */
            dataShape?: "requirement-records";
            /** @enum {string} */
            rendererType?: "data-grid/v1";
            schema?: {
                columns: components["schemas"]["DataGridColumnSchema"][];
            };
        };
        EditorDefinition: {
            options?: components["schemas"]["FieldOption"][];
            placeholder?: string;
            /** @enum {string} */
            type: "text" | "select" | "readonly";
        };
        FieldDefinition: {
            aggregatableMetrics: string[];
            editor?: components["schemas"]["EditorDefinition"];
            enumOptions?: components["schemas"]["FieldOption"][];
            filterableOps: string[];
            groupable: boolean;
            key: string;
            label: string;
            readable: boolean;
            relationKey?: string;
            rendererTypes: string[];
            sortable: boolean;
            sourcePath: string;
            valueType: string;
            writable: boolean;
        };
        FieldOption: {
            label: string;
            value: string;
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
        MutationDelta: {
            changes: {
                [key: string]: unknown;
            };
            concurrency?: components["schemas"]["MutationDeltaConcurrency"];
            context: components["schemas"]["MutationDeltaContext"];
            deltaType: string;
            entity: string;
            requestId?: string;
            target: components["schemas"]["MutationDeltaTarget"];
        };
        MutationDeltaConcurrency: {
            /** @enum {string} */
            policy: "reject_on_conflict";
            targetVersions: {
                [key: string]: number;
            };
        };
        MutationDeltaContext: {
            dataShape: string;
            querySchemaId?: string;
            rendererType: string;
            topic: string;
            widgetId?: string;
            workspaceId?: string;
        };
        MutationDeltaTarget: {
            ids: string[];
        };
        MutationExecuteRequest: {
            delta: components["schemas"]["MutationDelta"];
            idempotencyKey: string;
            previewToken: string;
        };
        MutationPreviewRequest: {
            delta: components["schemas"]["MutationDelta"];
        };
        MutationPreviewResponse: {
            affectedVersions: {
                [key: string]: number;
            };
            commandPreview: components["schemas"]["CommandPreview"];
            previewToken: string;
            requiresApproval: boolean;
            workspacePatchPlan?: components["schemas"]["WorkspacePatch"];
        };
        MutationResult: {
            affectedVersions: {
                [key: string]: number;
            };
            commandPreview: components["schemas"]["CommandPreview"];
            refreshPolicy: components["schemas"]["WorkspaceRefreshPolicy"];
            workspacePatch?: components["schemas"]["WorkspacePatch"];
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
        QueryField: {
            key: string;
        };
        QueryFilter: {
            field: string;
            /** @enum {string} */
            op: "eq" | "neq" | "contains" | "in" | "gte" | "lte" | "gt" | "lt";
            value: unknown;
        };
        QueryGroupBy: {
            field: string;
        };
        QueryMetric: {
            as: string;
            field?: string;
            /** @enum {string} */
            type: "count" | "sum" | "avg" | "min" | "max";
        };
        QueryPagination: {
            page: number;
            pageSize: number;
        };
        QueryRelation: {
            fields: components["schemas"]["QueryField"][];
            key: string;
        };
        QuerySchema: {
            dataShape: string;
            entity: string;
            fields?: components["schemas"]["QueryField"][];
            filters?: components["schemas"]["QueryFilter"][];
            groupBy?: components["schemas"]["QueryGroupBy"][];
            id?: string;
            metrics?: components["schemas"]["QueryMetric"][];
            /** @enum {string} */
            mode: "record" | "aggregate";
            pagination?: components["schemas"]["QueryPagination"];
            relations?: components["schemas"]["QueryRelation"][];
            rendererType: string;
            sort?: components["schemas"]["QuerySort"][];
            topic: string;
        };
        QuerySort: {
            /** @enum {string} */
            direction: "asc" | "desc";
            field: string;
        };
        RelatedProjectRow: {
            id: string;
            ownerName: string;
            projectName: string;
            projectTime: string;
            status: string;
        };
        RendererDefinition: {
            capabilities: {
                [key: string]: boolean;
            };
            dataShape: string;
            optionalFieldSets: string[][];
            rendererType: string;
            requiredFieldSets: string[][];
            supportedActions: string[];
            supportedEntities: string[];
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
        SlicePayload: {
            capabilities: {
                [key: string]: boolean;
            };
            data: {
                [key: string]: unknown;
            };
            dataShape: string;
            meta?: components["schemas"]["SlicePayloadMeta"];
            rendererType: string;
            schema: {
                [key: string]: unknown;
            };
        };
        SlicePayloadMeta: {
            entity?: string;
            querySchemaId?: string;
            totalCount?: number;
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
        TreeTableItem: components["schemas"]["RequirementListItem"] & {
            children?: components["schemas"]["TreeTableItem"][];
        };
        WorkbenchCatalogEntity: {
            blockTypes: string[];
            entity: string;
            topic: string;
        };
        WorkbenchCatalogResponse: {
            blocks: components["schemas"]["BlockDefinitionDescriptor"][];
            commands: components["schemas"]["CommandDefinition"][];
            entities: components["schemas"]["WorkbenchCatalogEntity"][];
            fields: components["schemas"]["FieldDefinition"][];
            renderers: components["schemas"]["RendererDefinition"][];
        };
        WorkspacePatch: {
            patches: components["schemas"]["WorkspacePatchOperation"][];
        };
        WorkspacePatchOperation: {
            /** @enum {string} */
            op: "replaceWidget";
            widget: {
                [key: string]: unknown;
            };
            widgetId: string;
            workspaceId: string;
        } | {
            items: unknown[];
            /** @enum {string} */
            op: "appendWidgetItems";
            widgetId: string;
            workspaceId: string;
        } | {
            /** @enum {string} */
            op: "appendRegionWidget";
            region: string;
            widget: {
                [key: string]: unknown;
            };
            workspaceId: string;
        } | {
            /** @enum {string} */
            op: "removeWidget";
            widgetId: string;
            workspaceId: string;
        } | {
            meta: {
                [key: string]: string;
            };
            /** @enum {string} */
            op: "updateWorkspaceMeta";
            workspaceId: string;
        };
        WorkspaceRefreshPolicy: {
            /** @enum {string} */
            mode: "none" | "replace_slice" | "requery";
            querySchemaId?: string;
            slicePayload?: components["schemas"]["SlicePayload"];
            widgetId?: string;
            workspaceId?: string;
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
    getWorkbenchCatalog: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Workbench field, renderer, and command catalog */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkbenchCatalogResponse"];
                };
            };
        };
    };
    postWorkbenchDeltaExecute: {
        parameters: {
            query?: never;
            header?: {
                "X-Demo-Actor-Id"?: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MutationExecuteRequest"];
            };
        };
        responses: {
            /** @description Mutation execution result */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MutationResult"];
                };
            };
        };
    };
    postWorkbenchDeltaPreview: {
        parameters: {
            query?: never;
            header?: {
                "X-Demo-Actor-Id"?: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MutationPreviewRequest"];
            };
        };
        responses: {
            /** @description Delta preview response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MutationPreviewResponse"];
                };
            };
        };
    };
    postWorkbenchQuery: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["QuerySchema"];
            };
        };
        responses: {
            /** @description Renderer payload for a legal workbench query */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SlicePayload"];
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
