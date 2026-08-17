/**
 * @NApiVersion 2.1
 * @NModuleScope Public
*/

define(["N/runtime", 'N/render', 'N/file', './NS_FreeMarker_LBRY_V2.1.js'],

    function (runtime, render, file, FreeMarker) {
        const fileTemplateContent = "./NS_FTL_Account_Receivable.ftl";

        function createFileRender(transactionJSON, ftlTemplateName) {

            try {
                var test = file.load({ id: ftlTemplateName });

                var renderer = render.create();
                renderer.templateContent = FreeMarker.create(test.getContents());

                var jsonString = {
                    text: JSON.stringify(transactionJSON)
                };

                renderer.addCustomDataSource({
                    format: render.DataSource.OBJECT,
                    alias: 'jsonString',
                    data: jsonString
                });

                var outputFile = renderer.renderAsString();

                return outputFile;

            } catch (error) {
                log.error('[ RenderTemplate - createFileRender ]', e);
            }
        }

        return {
            createFileRender
        }
    }
)


