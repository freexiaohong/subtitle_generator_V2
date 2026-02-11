import { BrowserRouter, Routes, Route } from 'react-router-dom';
import type { AzureConfig } from './types';
import { TranscriptionProvider } from './contexts/TranscriptionContext';
import { HomePage } from './pages/HomePage';
import { EditPage } from './pages/EditPage';

const azureConfig: AzureConfig = {
  endpoint: import.meta.env.VITE_AZURE_ENDPOINT ?? '',
  deploymentName: import.meta.env.VITE_AZURE_WHISPER_DEPLOYMENT ?? '',
  gptDeploymentName: import.meta.env.VITE_AZURE_GPT_DEPLOYMENT ?? '',
  apiKey: import.meta.env.VITE_AZURE_API_KEY ?? '',
};

const configValid = !!(
  azureConfig.endpoint.trim() &&
  azureConfig.deploymentName.trim() &&
  azureConfig.apiKey.trim()
);

function App() {
  return (
    <BrowserRouter>
      <TranscriptionProvider>
        <Routes>
          <Route path="/" element={<HomePage azureConfig={azureConfig} configValid={configValid} />} />
          <Route path="/edit/:id" element={<EditPage azureConfig={azureConfig} />} />
        </Routes>
      </TranscriptionProvider>
    </BrowserRouter>
  );
}

export default App;
