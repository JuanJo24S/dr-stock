package com.drstock.health.infrastructure;

import com.drstock.health.application.ProcessUptime;

import java.lang.management.ManagementFactory;

class JvmUptime implements ProcessUptime {

    @Override
    public long millis() {
        return ManagementFactory.getRuntimeMXBean().getUptime();
    }
}
