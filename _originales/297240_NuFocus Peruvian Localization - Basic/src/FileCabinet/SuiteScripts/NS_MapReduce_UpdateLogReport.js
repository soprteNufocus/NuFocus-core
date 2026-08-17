/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N'],

    (N) => {

        const { record, search, log } = N;


        const SCRIPTS_GENERATOR = [
            'customscript_ns_schedule_ple_14',
            'customscript_ns_schedule_ple_8_1',
            'customscript_ns_schedule_ple_8_2',
            'customscript_libro_diario_map_reduce',
            'customscript_ns_schedule_ple_5_3_cuentas',
            'customscript_libro_mayor_map_reduce',
            'customscript_ns_schedule_kardex_repo_21',
            'customscript_ns_schedule_balance_comprob',
            'customscript_ns_schedule_ple_4_retenc',
            'customscript_ns_schedule_plame_4ta',
            'customscript_ns_schedule_ple_14_res',
            'customscript_ns_mprd_ple_10_efectivo',
            'customscript_ns_mprd_ple_12_cxc_comer',
            'customscript_ns_mprd_ple_14_cxc_perso',
            'customscript_ns_mprd_ple_16_cxc_div',
            'customscript_ns_schdl_ple_19',
            'customscript_ns_schdl_ple_20_21',
            'customscript_ns_schdl_ple_30',
            'customscript_ns_schedule_ple_9_1',
            'customscript_ns_schedule_ple_9_2',
            'customscript_ns_schdl_dam_report',
            'customscript_ns_schedule_ple_10_2',
            'customscript_ns_schedule_ple_10_1',
            'customscript_ns_schedule_kardex_repo_21',
            'customscript_ns_ple_balance_comprobacion'
        ]

        const getInputData = (inputContext) => {

            let isInQueue = false;


            let logResult = [];

            search.create({
                type: 'scheduledscriptinstance',
                filters: [
                    ["status", "anyof", "PENDING", "PROCESSING"]
                ],
                columns: ['script.scriptid']
            }).run().each(node => {

                let scriptId = node.getValue(node.columns[0]);
                scriptId = scriptId.toLowerCase();

                if (SCRIPTS_GENERATOR.indexOf(scriptId) > -1) {
                    isInQueue = true;
                    return false;
                }
                return true;
            })


            if (!isInQueue) {

                search.create({
                    type: 'customrecord_ns_custrec_gen_logs',
                    columns: ['internalid'],
                    filters: [
                        ["custrecord_ns_status_log", "contains", "proc"]
                    ]
                }).run().each(node => {
                    let id = node.id;
                    logResult.push(id);
                    return true;
                })

            }
            return logResult;

        }

        const map = (mapContext) => {

            try {

                let logId = mapContext.value;
                log.debug('log id', logId);
                let logRecord = record.load({
                    type: 'customrecord_ns_custrec_gen_logs',
                    id: logId
                });

                logRecord.setValue('custrecord_ns_status_log', 'Failed');

                logRecord.save({ disableTriggers: true, ignoreMandatoryFields: true })

            } catch (err) {

            }

        }

        const summarize = (summaryContext) => {
            return true;
        }

        return { getInputData, map, summarize }

    });
