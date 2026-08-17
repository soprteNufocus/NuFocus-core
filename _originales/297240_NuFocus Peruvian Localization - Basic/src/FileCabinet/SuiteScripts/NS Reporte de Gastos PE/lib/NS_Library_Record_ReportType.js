/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

/*
  09/09/2022 (Richard Galvez)
  -< Create the Report Type Operations. 
*/

define(['N'],

    function (N) {

        /* Standard Modules */
        var record = N.record;
        var search = N.search;
        var runtime = N.runtime;

        var RecordReportType = {
            type: 'customrecord_ns_report_type',
            fields: {
                'name': 'name',
                'code': 'custrecord_ns_cod_report_type',
                'executeFlow': 'custrecord_ns_start_flow'
            }
        }

        function isEnableTheFlow(reportTypeValue) {

            var searchContext = search.lookupFields({
                type: RecordReportType.type,
                id: reportTypeValue,
                columns: [RecordReportType.fields.executeFlow]
            });

            var checkFlow = searchContext[RecordReportType.fields.executeFlow];
            if (checkFlow == 'T' || checkFlow == true)
                return true;

            return false;
        }


        return {
            isEnableTheFlow: isEnableTheFlow
        }
    });
