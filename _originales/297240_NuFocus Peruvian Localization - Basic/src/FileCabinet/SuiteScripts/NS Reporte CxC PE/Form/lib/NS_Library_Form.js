/**
 * @NApiVersion 2.1
 * @NModuleScope Public
*/

define(["N/search", "N/task", "N/redirect", "N/file"],
    function (search, task, redirect, file) {
        const fieldDefaultValue = { source: null, container: null };
        const searchFilterDefaultValue = { join: null, formula: null, summary: null };

        let addFieldGroup = (form, id, label) => {
            form.addFieldGroup({
                id,
                label
            });
        }

        let addField = (netsuiteObject, id, label, type, { source = null, container = null } = fieldDefaultValue) => {
            return netsuiteObject.addField({
                id,
                label,
                type,
                source,
                container
            });
        }

        let addSelectOption = (field, value, text) => {
            field.addSelectOption({
                value,
                text
            });
        }

        let createSearch = (type, filters, columns) => {
            return search.create({
                type,
                filters,
                columns
            });
        }

        let createSearchFilter = (name, operator, values, { join = null, formula = null, summary = null } = searchFilterDefaultValue) => {
            return search.createFilter({
                name,
                join,
                operator,
                values,
                formula,
                summary
            });
        }

        let fillSelectFieldBySearch = (field, search) => {
            let searchResult = search.run().getRange(0, 1000);

            for (let valueSearchResult of searchResult) {
                let columns = valueSearchResult.columns;
                let selectValue = valueSearchResult.getValue(columns[0]);
                let selectText = valueSearchResult.getValue(columns[1]);
                addSelectOption(field, selectValue, selectText);
            }
        }

        let addSublist = (form, id, label, type, tab = null) => {
            return form.addSublist({
                id,
                label,
                type,
                tab
            });
        }

        let lookupFields = (type, id, columns) => {
            return search.lookupFields({
                type,
                id,
                columns
            });
        }

        let createTask = (taskType, scriptId, deploymentId, params = {}) => {
            return task.create({
                taskType,
                scriptId,
                deploymentId,
                params
            });
        }

        let redirectToSuitlet = (scriptId, deploymentId, parameters = {}) => {
            redirect.toSuitelet({
                scriptId,
                deploymentId,
                parameters
            });
        }

        let fillSublistBySearch = (sublist, search) => {
            const searchResult = search.run().getRange(0, 1000);
            const downloadIconFile = loadFile("../source/download-icon.png");
            const downloadIconHtml = `<img style="width:18px;height:18px;" src="${downloadIconFile.url}"/>`;
            let line = 0;
            for (const valueSearchResult of searchResult) {
                const columns = valueSearchResult.columns;
                const internalId = valueSearchResult.getValue("internalid") || "";
                const generatedBy = valueSearchResult.getText("owner") || "";
                const dateCreated = valueSearchResult.getValue("created") || "";
                const subsidiary = valueSearchResult.getText("custrecord_ns_pe_lg_hist_subsidiary") || "";
                const period = valueSearchResult.getValue("custrecord_ns_pe_lg_hist_period") || "";
                const accountingReport = valueSearchResult.getText("custrecord_ns_pe_lg_hist_accounting_rpt") || "";
                const fileName = valueSearchResult.getValue("custrecord_ns_pe_lg_hist_file_name") || "";
                const fileUrl = valueSearchResult.getValue("custrecord_ns_pe_lg_hist_file_url") || "";
                //let downloadLink = `<a target="_blank" href="${file}">${downloadIconHtml}</a>`;
                if (fileUrl) {
                    const downloadLink = `<a target="_blank" href="${fileUrl}">Descargar</a>`;
                    setSublistValue(sublist, "custpage_ns_download", line, downloadLink);
                }
                setSublistValue(sublist, "custpage_ns_id", line, internalId);
                setSublistValue(sublist, "custpage_ns_generate_by", line, generatedBy);
                setSublistValue(sublist, "custpage_ns_date_created", line, dateCreated);
                setSublistValue(sublist, "custpage_ns_subsidiary", line, subsidiary);
                setSublistValue(sublist, "custpage_ns_period", line, period);
                setSublistValue(sublist, "custpage_ns_accounting_rpt", line, accountingReport);
                setSublistValue(sublist, "custpage_ns_file", line, fileName);
                line++;
            }
        }

        let loadFile = (id) => {
            return file.load({
                id
            });
        }

        let setSublistValue = (sublist, id, line, value) => {
            if (!value) return;
            sublist.setSublistValue({
                id,
                line,
                value
            });
        }

        let fillSelectFieldBySearchInClient = (field, search) => {
            let searchResult = search.run().getRange(0, 1000);

            for (let valueSearchResult of searchResult) {
                let columns = valueSearchResult.columns;
                let selectValue = valueSearchResult.getValue(columns[0]);
                let selectText = valueSearchResult.getValue(columns[1]);
                insertSelectOption(field, selectValue, selectText);
            }
        }

        let insertSelectOption = (field, value, text) => {
            field.insertSelectOption({
                value,
                text
            });
        }

        return {
            addFieldGroup,
            addField,
            addSelectOption,
            createSearch,
            createSearchFilter,
            fillSelectFieldBySearch,
            fillSublistBySearch,
            addSublist,
            lookupFields,
            createTask,
            redirectToSuitlet,
            loadFile
        }
    }
)