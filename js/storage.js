
/*
 * Architecture & Storage Layer
 */

(function () {
    "use strict";

    const PREFIX = "recipeFinder_";

    const TABLES = ["users", "recipes", "favorites"];

    // Validate table name
    function validateTable(table) {
        if (!TABLES.includes(table)) {
            throw new Error("Invalid table: " + table);
        }
    }

    // Get table storage key
    function tableKey(table) {
        validateTable(table);
        return PREFIX + table;
    }

    // Get counter key
    function counterKey(table) {
        validateTable(table);
        return PREFIX + table + "_nextId";
    }

    // Get all records
    function getAll(table) {
        const data = localStorage.getItem(tableKey(table));

        if (!data) {
            return [];
        }

        try {
            const records = JSON.parse(data);
            return Array.isArray(records) ? records : [];
        } catch (error) {
            console.error("Storage error:", error);
            return [];
        }
    }

    // Save records
    function saveAll(table, records) {
        localStorage.setItem(
            tableKey(table),
            JSON.stringify(records)
        );
    }

    // Get record by ID
    function getById(table, id) {
        return getAll(table).find(
            record => record.id === Number(id)
        ) || null;
    }

    // Generate unique ID
    function getNextId(table) {
        const key = counterKey(table);
        const records = getAll(table);

        const highestId = records.reduce(
            (max, record) => Math.max(max, Number(record.id) || 0),
            0
        );

        const savedCounter =
            Number(localStorage.getItem(key)) || 1;

        const nextId = Math.max(
            savedCounter,
            highestId + 1
        );

        localStorage.setItem(key, String(nextId + 1));

        return nextId;
    }

    // Insert new record
    function insert(table, record) {
        if (!record || typeof record !== "object" ||
            Array.isArray(record)) {
            throw new TypeError("Record must be an object");
        }

        const records = getAll(table);

        const newRecord = {
            ...record,
            id: getNextId(table)
        };

        records.push(newRecord);

        saveAll(table, records);

        return newRecord;
    }

    // Update existing record
    function update(table, id, changes) {
        const records = getAll(table);

        const index = records.findIndex(
            record => record.id === Number(id)
        );

        if (index === -1) {
            return null;
        }

        records[index] = {
            ...records[index],
            ...changes,
            id: records[index].id
        };

        saveAll(table, records);

        return records[index];
    }

    // Delete record
    function remove(table, id) {
        const records = getAll(table);

        const remaining = records.filter(
            record => record.id !== Number(id)
        );

        if (remaining.length === records.length) {
            return false;
        }

        saveAll(table, remaining);

        return true;
    }

    // Search records
    function find(table, predicate) {
        if (typeof predicate !== "function") {
            throw new TypeError("Predicate must be a function");
        }

        return getAll(table).filter(predicate);
    }

    // Export storage functions
    window.AppStorage = Object.freeze({
        getAll,
        getById,
        insert,
        update,
        remove,
        find
    });

})();
