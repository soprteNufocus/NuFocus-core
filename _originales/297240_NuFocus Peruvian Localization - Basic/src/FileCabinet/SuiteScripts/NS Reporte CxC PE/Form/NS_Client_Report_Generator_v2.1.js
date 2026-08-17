/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
*/
define(["N/search"],
    function (search) {

        const pageInit = (context) => {
            hideFields(context.currentRecord);
            setDefaultValues(context.currentRecord);
        }

        const validateField = (context) => {
            let { currentRecord, fieldId } = context;
            console.log("fieldId: ", fieldId);

            if (fieldId == "custpage_ns_report_type") {
                hideFields(currentRecord);
                let reportId = currentRecord.getValue("custpage_ns_report_type");
                if (reportId == 0) return true;
                if(reportId == 2){
                  currentRecord.getField("custpage_ns_subsidiary").isDisplay = true;
                  currentRecord.getField("custpage_ns_period_name").isDisplay = true;
                  currentRecord.getField("custpage_ns_customer").isDisplay = false;
                  currentRecord.getField("custpage_ns_final_customer").isDisplay = false;
                  currentRecord.getField("custpage_ns_statement_date").isDisplay = false;
                  currentRecord.getField("custpage_ns_start_date").isDisplay = false;
                  currentRecord.getField("custpage_ns_show_open_trades").isDisplay = false;
                }else{
                  currentRecord.getField("custpage_ns_subsidiary").isDisplay = true;
                  currentRecord.getField("custpage_ns_customer").isDisplay = true;
                  currentRecord.getField("custpage_ns_final_customer").isDisplay = true;
                  currentRecord.getField("custpage_ns_statement_date").isDisplay = true;
                  currentRecord.getField("custpage_ns_start_date").isDisplay = true;
                  currentRecord.getField("custpage_ns_show_open_trades").isDisplay = true;
                  currentRecord.getField("custpage_ns_period_name").isDisplay = false;
                }
                
            }

            if (fieldId == "custpage_ns_customer") {
                let customerId = currentRecord.getValue("custpage_ns_customer");
                if (!customerId) return true;
                let subsidiaryField = currentRecord.getField("custpage_ns_subsidiary");
                subsidiaryField.removeSelectOption(null);
                fillSubsidiarySelect(subsidiaryField, customerId);


            }

            /*
            if (fieldId == "custpage_ns_subsidiary") {
                let subsidiaryId = currentRecord.getValue("custpage_ns_subsidiary");
                if (!subsidiaryId) return true;
                let customerField = currentRecord.getField("custpage_ns_customer");
                let finalCustomerField = currentRecord.getField("custpage_ns_final_customer");
                customerField.removeSelectOption(null);
                finalCustomerField.removeSelectOption(null);
                //fillCustomerSelect(customerField, finalCustomerField, subsidiaryId);
            }*/
            return true;
        }

        const hideFields = (currentRecord) => {
            currentRecord.getField("custpage_ns_subsidiary").isDisplay = false;
            currentRecord.getField("custpage_ns_customer").isDisplay = false;
            currentRecord.getField("custpage_ns_final_customer").isDisplay = false;
            currentRecord.getField("custpage_ns_statement_date").isDisplay = false;
            currentRecord.getField("custpage_ns_start_date").isDisplay = false;
            currentRecord.getField("custpage_ns_show_open_trades").isDisplay = false;
            currentRecord.getField("custpage_ns_period_name").isDisplay = false;
        }

        const setDefaultValues = (currentRecord) => {
            currentRecord.setValue('custpage_ns_report_type', 1);
            currentRecord.setValue('custpage_ns_statement_date', new Date());
        }

        let fillCustomerSelect = (customerField, finalCustomerField, subsidiaryId) => {
            let customerSearch = search.create({
                type: "customer",
                filters: [["subsidiary", "anyof", subsidiaryId]],
                columns: ["altname"]
            });
            let pagedData = customerSearch.runPaged({
                pageSize: 1000
            });

            pagedData.pageRanges.forEach(function (pageRange) {
                let page = pagedData.fetch({
                    index: pageRange.index
                });
                page.data.forEach(function (result) {
                    let customerId = result.id;
                    let name = result.getValue('altname');
                    customerField.insertSelectOption({ value: customerId, text: name });
                    finalCustomerField.insertSelectOption({ value: customerId, text: name });
                });
            });
        }

        let fillSubsidiarySelect = (subsidiaryField, customerId) => {
            let customerSearchResult = search.create({
                type: "customer",
                filters: [["internalid", "anyof", customerId]],
                columns: ["msesubsidiary.internalid", "msesubsidiary.name"]
            }).run().getRange(0, 1000);

            for (let i = 0; i < customerSearchResult.length; i++) {
                let columns = customerSearchResult[i].columns;
                let subsidiaryId = customerSearchResult[i].getValue(columns[0]);
                let name = customerSearchResult[i].getValue(columns[1]);
                subsidiaryField.insertSelectOption({ value: subsidiaryId, text: name });
            }
        }
        /*
        let fillCustomerSelect = (field, subsidiaryId) => {
            let filters = [];
            filters.push(formLBRY.createSearchFilter("isinactive", search.Operator.IS, "F"));
            filters.push(formLBRY.createSearchFilter("subsidiary", search.Operator.ANYOF, subsidiaryId));
            let columns = ["internalid", "altname"];
            let newSearch = formLBRY.createSearch("customer", filters, columns);
            formLBRY.insertSelectOption(field, 0, "-- Seleccione --");
            formLBRY.fillSelectFieldBySearchInClient(field, newSearch);
        }*/


        return {
            pageInit,
            //saveRecord,
            validateField,
            //fieldChanged
        }
    }
);