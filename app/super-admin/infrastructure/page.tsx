import VpsPanel from './VpsPanel';
import { SuperAdminInfrastructureView } from '@/components/infrastructure';

export default function InfrastructureTelemetryPage() {
  return (
    <>
      <VpsPanel />
      <SuperAdminInfrastructureView />
    </>
  );
}
