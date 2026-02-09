import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import type { AzureConfig } from '../types';

interface AzureConfigInputProps {
  config: AzureConfig;
  onChange: (config: AzureConfig) => void;
}

export function AzureConfigInput({ config, onChange }: AzureConfigInputProps) {
  const [keyVisible, setKeyVisible] = useState(false);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="azure-endpoint" className="block text-sm font-medium text-gray-300">
          Azure OpenAI Endpoint
        </label>
        <input
          id="azure-endpoint"
          type="text"
          value={config.endpoint}
          onChange={(e) => onChange({ ...config, endpoint: e.target.value })}
          placeholder="https://your-resource.openai.azure.com"
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2.5 text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="deployment-name" className="block text-sm font-medium text-gray-300">
          Whisper Deployment Name
        </label>
        <input
          id="deployment-name"
          type="text"
          value={config.deploymentName}
          onChange={(e) => onChange({ ...config, deploymentName: e.target.value })}
          placeholder="whisper"
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2.5 text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="gpt-deployment-name" className="block text-sm font-medium text-gray-300">
          GPT Deployment Name
          <span className="ml-1 text-xs text-gray-500">(for translation)</span>
        </label>
        <input
          id="gpt-deployment-name"
          type="text"
          value={config.gptDeploymentName}
          onChange={(e) => onChange({ ...config, gptDeploymentName: e.target.value })}
          placeholder="gpt-4o"
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2.5 text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="api-key" className="block text-sm font-medium text-gray-300">
          API Key
        </label>
        <div className="relative">
          <input
            id="api-key"
            type={keyVisible ? 'text' : 'password'}
            value={config.apiKey}
            onChange={(e) => onChange({ ...config, apiKey: e.target.value })}
            placeholder="Your Azure OpenAI API key"
            className="w-full rounded-lg border border-gray-700 bg-gray-900 px-4 py-2.5 pr-12 text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="button"
            onClick={() => setKeyVisible(!keyVisible)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200"
            aria-label={keyVisible ? 'Hide API key' : 'Show API key'}
          >
            {keyVisible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </div>

      <p className="text-xs text-gray-500">
        Your credentials stay in your browser only. They are never sent anywhere other than your Azure endpoint.
      </p>
    </div>
  );
}
