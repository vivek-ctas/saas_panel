export interface cronLogModel {
    title: string;
    cron_time: string;
    isRunning: boolean;
    isExecuted: boolean;
    startTime: Date;
    endTime: Date;
}
