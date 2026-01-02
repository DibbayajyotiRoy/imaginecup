import { SearchClient, AzureKeyCredential as SearchCredential } from "@azure/search-documents";
import { EventHubProducerClient } from "@azure/event-hubs";
import { CosmosClient } from "@azure/cosmos";
import { OpenAI } from "openai";

// Environment variables
const AZURE_OPENAI_ENDPOINT = process.env.AZURE_OPENAI_ENDPOINT || "";
const AZURE_OPENAI_KEY = process.env.AZURE_OPENAI_KEY || "";
const AZURE_SEARCH_ENDPOINT = process.env.AZURE_SEARCH_ENDPOINT || "";
const AZURE_SEARCH_KEY = process.env.AZURE_SEARCH_KEY || "";
const AZURE_EVENTHUB_CONNECTION_STRING = process.env.AZURE_EVENTHUB_CONNECTION_STRING || "";
const AZURE_COSMOS_ENDPOINT = process.env.AZURE_COSMOS_ENDPOINT || "";
const AZURE_COSMOS_KEY = process.env.AZURE_COSMOS_KEY || "";

// OpenAI Client (using regular openai pkg for better DX with latest models, but configured for Azure)
export const getOpenAIClient = () => {
    return new OpenAI({
        apiKey: AZURE_OPENAI_KEY,
        baseURL: `${AZURE_OPENAI_ENDPOINT}/openai/deployments/gpt-4o`,
        defaultQuery: { 'api-version': '2024-02-15-preview' },
        defaultHeaders: { 'api-key': AZURE_OPENAI_KEY },
    });
};

// Search Client
export const getSearchClient = (indexName: string) => {
    return new SearchClient(
        AZURE_SEARCH_ENDPOINT,
        indexName,
        new SearchCredential(AZURE_SEARCH_KEY)
    );
};

// Event Hub Client
export const getEventHubClient = () => {
    return new EventHubProducerClient(AZURE_EVENTHUB_CONNECTION_STRING, "signals");
};

// Cosmos DB Client
export const getCosmosClient = () => {
    return new CosmosClient({
        endpoint: AZURE_COSMOS_ENDPOINT,
        key: AZURE_COSMOS_KEY
    });
};

// Mock Utilities for Demo Mode
export const isDemoMode = !AZURE_OPENAI_KEY;

export const mockDelay = (ms: number) => new Promise(res => setTimeout(res, ms));
