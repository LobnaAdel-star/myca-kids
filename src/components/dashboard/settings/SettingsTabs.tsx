'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import type { Me } from '@/lib/api';
import { NotificationSettingsPanel } from '../NotificationSettingsPanel';
import { ChangePasswordForm } from './ChangePasswordForm';
import { GeneralDetailsForm } from './GeneralDetailsForm';
import { SecurityPanel } from './SecurityPanel';

const TABS = [
  { value: 'general', label: 'التفاصيل العامة' },
  { value: 'password', label: 'تغيير كلمة المرور' },
  { value: 'notifications', label: 'الإشعارات' },
  { value: 'security', label: 'الأمان' },
] as const;

export function SettingsTabs({ me }: { me: Me }) {
  return (
    <Tabs defaultValue="general" className="flex min-w-0 flex-col gap-4 sm:gap-6 lg:flex-row lg:items-start">
      <TabsList className="scrollbar-hide h-fit w-full shrink-0 justify-start gap-1 overflow-x-auto rounded-2xl border-b-0 bg-card p-1.5 shadow-sm lg:w-[260px] lg:flex-col lg:items-stretch lg:overflow-visible lg:p-2">
        {TABS.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            className={cn(
              'h-11 w-auto shrink-0 justify-start whitespace-nowrap rounded-lg border-b-0 px-3 text-sm font-semibold text-primary lg:h-10 lg:w-full lg:text-base',
              'data-[state=active]:bg-secondary-50 data-[state=active]:text-primary',
              'data-[state=inactive]:hover:bg-surface-2',
            )}
          >
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>

      <div className="min-w-0 flex-1">
        <TabsContent value="general" className="mt-0">
          <GeneralDetailsForm me={me} />
        </TabsContent>
        <TabsContent value="password" className="mt-0">
          <ChangePasswordForm />
        </TabsContent>
        <TabsContent value="notifications" className="mt-0">
          <NotificationSettingsPanel />
        </TabsContent>
        <TabsContent value="security" className="mt-0">
          <SecurityPanel me={me} />
        </TabsContent>
      </div>
    </Tabs>
  );
}
