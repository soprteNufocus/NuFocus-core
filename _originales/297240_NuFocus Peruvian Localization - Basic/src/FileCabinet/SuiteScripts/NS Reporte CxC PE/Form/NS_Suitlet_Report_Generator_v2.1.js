/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
*/
define(["N/ui/serverWidget", "N/search", "N/task", "N/log", "./lib/NS_Library_Form"],
    function (serverWidget, search, task, log, formLBRY) {

        const clientScript = "./NS_Client_Report_Generator_v2.1";

        const onRequest = (context) => {
            const method = context.request.method;
            log.error("Method", method);
            try {
                if (method == "GET") {
                    getRequest(context);
                }
                if (method == "POST") {
                    postRequest(context);
                }
            } catch (error) {
                log.error("error", error);
            }
        }

        const getRequest = (context) => {
            const title = "NS Estados de Cuenta por Cliente Individual";

            let form = serverWidget.createForm(title);

            formLBRY.addFieldGroup(form, "custpage_fg_report_type", "Tipo de Reporte");
            let reportTypeField = formLBRY.addField(form, "custpage_ns_report_type", "Reporte", serverWidget.FieldType.SELECT, { container: "custpage_fg_report_type" });
            reportTypeField.isMandatory = true;
            fillSelectField(reportTypeField);

            formLBRY.addFieldGroup(form, "custpage_fg_main_filters", "Filtros Principales");

            let customerField = formLBRY.addField(form, "custpage_ns_customer", "Cliente macro", serverWidget.FieldType.SELECT, { source: "customer", container: "custpage_fg_main_filters" });
            customerField.isMandatory = true; // <-- AJUSTE: Cliente macro obligatorio
            
            let finalCustomerTwoField = formLBRY.addField(form, "custpage_ns_final_customer", "Cliente final", serverWidget.FieldType.SELECT, { source: "customer", container: "custpage_fg_main_filters" });
            //finalCustomerTwoField.isMandatory = true;
            
          	let subsidiaryField = formLBRY.addField(form, "custpage_ns_subsidiary", "Subsidiaria", serverWidget.FieldType.SELECT, { source: "subsidiary", container: "custpage_fg_main_filters" });
            subsidiaryField.isMandatory = true;
            
            let startDateField = formLBRY.addField(form, "custpage_ns_start_date", "Fecha de inicio", serverWidget.FieldType.DATE, { container: "custpage_fg_main_filters" });
            //startDateField.isMandatory = true;
            
            let statementDateField = formLBRY.addField(form, "custpage_ns_statement_date", "Fecha estado de cuenta", serverWidget.FieldType.DATE, { container: "custpage_fg_main_filters" });
            statementDateField.isMandatory = true;
            
            let showOpenTradesField = formLBRY.addField(form, "custpage_ns_show_open_trades", "Mostrar solo operaciones abiertas", serverWidget.FieldType.CHECKBOX, { container: "custpage_fg_main_filters" });
            showOpenTradesField.isMandatory = true;
            
            let periodName = formLBRY.addField(form, "custpage_ns_period_name", "Periodo", serverWidget.FieldType.SELECT, { source: "accountingperiod", container: "custpage_fg_main_filters" });
            periodName.isMandatory = true;
            
            let sublist = formLBRY.addSublist(form, "custpage_ns_log_sublist", "Log de generación", serverWidget.SublistType.STATICLIST);
            formLBRY.addField(sublist, "custpage_ns_id", "Id", serverWidget.FieldType.TEXT);
            formLBRY.addField(sublist, "custpage_ns_generate_by", "Generado Por", serverWidget.FieldType.TEXT);
            formLBRY.addField(sublist, "custpage_ns_date_created", "Fecha de Creación", serverWidget.FieldType.TEXT);
            formLBRY.addField(sublist, "custpage_ns_subsidiary", "Subsidiaria", serverWidget.FieldType.TEXT);
            formLBRY.addField(sublist, "custpage_ns_period", "Periodo", serverWidget.FieldType.TEXT);
            formLBRY.addField(sublist, "custpage_ns_accounting_rpt", "Reporte Contable", serverWidget.FieldType.TEXT);
            formLBRY.addField(sublist, "custpage_ns_file", "Archivo", serverWidget.FieldType.TEXT);
            formLBRY.addField(sublist, "custpage_ns_download", "Descargar", serverWidget.FieldType.TEXT);
            fillSublistField(sublist);
            sublist.addRefreshButton();

            formLBRY.addFieldGroup(form, "custpage_fg_main_filters", "Filtros Principales");
            form.addSubmitButton('Generar');
            form.addResetButton('Cancelar');
            form.clientScriptModulePath = clientScript;
            context.response.writePage(form);
        }

        const fillSelectField = (field) => {
            let filters = [];
            filters.push(formLBRY.createSearchFilter("isinactive", search.Operator.IS, "F"));
            let columns = ["internalid", "name"];
            let newSearch = formLBRY.createSearch("customrecord_ns_pe_report_generator", filters, columns);
            formLBRY.addSelectOption(field, 0, "-- Seleccione --");
            formLBRY.fillSelectFieldBySearch(field, newSearch);
        }

        const fillSublistField = (field) => {
            let filters = [];
            filters.push(formLBRY.createSearchFilter("isinactive", search.Operator.IS, "F"));
            let columns = [
                "internalid",
                "owner",
                search.createColumn({name: "created",sort: search.Sort.DESC}),
                "created",
                "custrecord_ns_pe_lg_hist_subsidiary",
                "custrecord_ns_pe_lg_hist_period",
                "custrecord_ns_pe_lg_hist_accounting_rpt", 
                "custrecord_ns_pe_lg_hist_file_name",
                "custrecord_ns_pe_lg_hist_file_url"
            ];
            let newSearch = formLBRY.createSearch("customrecord_ns_pe_log_history", filters, columns);
            formLBRY.fillSublistBySearch(field, newSearch);
        }

        const postRequest = (context) => {
            let parameters = context.request.parameters;
            let params = {};

            let reportId = parameters.custpage_ns_report_type;
            let { custrecordns_pe_rpt_gnrt_schdl_id: scriptId, custrecordns_pe_rpt_gnrt_deployment_id: deploymentId } = formLBRY.lookupFields("customrecord_ns_pe_report_generator", reportId, ["custrecordns_pe_rpt_gnrt_schdl_id", "custrecordns_pe_rpt_gnrt_deployment_id"]);

            if (reportId == "1") {
                params.custscript_ns_pe_rpt_acc_rec_reportid = parameters.custpage_ns_report_type;
                params.custscript_ns_pe_rpt_acc_rec_subsidiary = parameters.custpage_ns_subsidiary;
                params.custscript_ns_pe_rpt_acc_rec_customer = parameters.custpage_ns_customer;
                params.custscript_ns_pe_rpt_acc_rec_final_cust = parameters.custpage_ns_final_customer || "";
                params.custscript_ns_pe_rpt_acc_rec_state_date = parameters.custpage_ns_statement_date;
                params.custscript_ns_pe_rpt_acc_rec_start_date = parameters.custpage_ns_start_date;
                params.custscript_ns_pe_rpt_acc_rec_open_trades = parameters.custpage_ns_show_open_trades;
            }
            if(reportId == "2"){
               log.error('parameters',parameters)
               params.custscript_ns_periodo_auditoria = {id: parameters.custpage_ns_period_name, 
                                                         name: parameters.inpt_custpage_ns_period_name};
               params.custscript_ns_subsidiaria_auditoria = parameters.custpage_ns_subsidiary;
            }
            log.error("params", params);

            let newTask = formLBRY.createTask(task.TaskType.SCHEDULED_SCRIPT, scriptId, deploymentId, params);
            newTask.submit();
            formLBRY.redirectToSuitlet("customscript_ns_pe_rpt_gntr_stlt_v21", "customdeploy_ns_pe_rpt_gntr_stlt_v21");
        }

        return {
            onRequest
        }
    }
)